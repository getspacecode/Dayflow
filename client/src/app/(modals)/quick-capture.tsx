import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text as RNText,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Animated from "react-native-reanimated";
import { revealUp } from "@/utils/animations";
import { gql, useMutation, useQuery } from "urql";
import {
  Clock,
  Flag,
} from "lucide-react-native";

import Text from "@/components/ui/Text";
import { Chip } from "@/components/ui/Chips";
import { toast } from "@/components/ui/Toast";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import { ensureNotificationPermission } from "@/data/notifications";
import { CreateTagDocument } from "@/api/tag";
import { DeleteTaskDocument } from "@/api/task";
import {
  CreateEventDocument,
  DeleteEventDocument,
  type Event,
} from "@/api/event";
import {
  CreateReminderDocument,
  DeleteReminderDocument,
} from "@/api/reminder";
import {
  CreateHabitDocument,
  DeleteHabitDocument,
} from "@/api/habit";
import { CreateNoteDocument, DeleteNoteDocument } from "@/api/note";
import {
  formatCaptureDateChip,
  formatCaptureLanding,
  formatDateKey,
  formatTimeKey,
  parseQuickCapture,
  type CaptureArea,
  type CaptureProject,
  type CaptureTag,
  type ParsedQuickCapture,
  type QuickCaptureType,
} from "@/utils/quickCapture";
import { eventOccursOnDate } from "@/utils/calendar";

const QuickCaptureDataDocument = gql`
  query QuickCaptureData {
    projects {
      id
      title
      color
      areaId
    }
    tags {
      id
      name
    }
    areas {
      id
      name
      color
      icon
    }
    events {
      id
      date
      startTime
      endTime
      allDay
      repeat
    }
  }
`;

const CreateTaskDocument = gql`
  mutation QuickCaptureTask(
    $title: String!
    $dueAt: String!
    $priority: Int
    $projectId: ID
    $areaId: ID
    $tags: [ID!]
  ) {
    createTask(
      title: $title
      dueAt: $dueAt
      priority: $priority
      projectId: $projectId
      areaId: $areaId
      reminder: 0
      repeat: "never"
      completed: false
      tags: $tags
    ) {
      id
    }
  }
`;

type QuickCaptureData = {
  projects: CaptureProject[];
  tags: CaptureTag[];
  areas: CaptureArea[];
  events: Pick<
    Event,
    "id" | "date" | "startTime" | "endTime" | "allDay" | "repeat"
  >[];
};

const TYPES: { id: QuickCaptureType; label: string }[] = [
  { id: "task", label: "Task" },
  { id: "event", label: "Event" },
  { id: "reminder", label: "Reminder" },
  { id: "habit", label: "Habit" },
  { id: "note", label: "Note" },
];

const PRIORITY_COLORS: Record<number, string> = {
  0: "#EF4444",
  1: "#F59E0B",
  2: "#3B82F6",
  3: "#9CA3AF",
};


const CAPTURE_FONT = {
  fontFamily: "Inter_400Regular",
  fontSize: 16,
  lineHeight: 22.4,
  includeFontPadding: false,
} as const;

const TOKEN_PATTERN =
  /#[a-z0-9_-]+|@[a-z0-9_-]+|![a-z0-9]+|\b(?:today|tonight|tomorrow|noon|midnight|next\s+(?:week|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues?|wed|thurs?|fri|sat|sun)|in\s+\d{1,2}\s+days?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?|\d{4}-\d{2}-\d{2}|\d{1,2}(?::\d{2})?\s*(?:am|pm)|(?:[01]?\d|2[0-3]):[0-5]\d)\b/gi;

type HighlightKind = "date" | "tag" | "project" | "priority";

function tokenKind(token: string, type: QuickCaptureType): HighlightKind | null {
  if (token.startsWith("#")) return type === "task" ? "tag" : null;
  if (token.startsWith("@")) {
    return type === "task" || type === "event" || type === "reminder"
      ? "project"
      : null;
  }
  if (token.startsWith("!")) return type === "task" ? "priority" : null;
  return type === "task" || type === "event" || type === "reminder"
    ? "date"
    : null;
}

function CaptureHighlightText({
  text,
  type,
  isDark,
}: {
  text: string;
  type: QuickCaptureType;
  isDark: boolean;
}) {
  const primary = getColor("textPrimary", isDark);
  const accent = getColor("accent", isDark);
  const warning = getColor("warning", isDark);
  const styles: Record<HighlightKind, { backgroundColor: string; color: string }> = {
    date: {
      backgroundColor: withOpacity(warning, isDark ? 0.22 : 0.18),
      color: isDark ? warning : "#B45309",
    },
    priority: {
      backgroundColor: withOpacity(warning, isDark ? 0.22 : 0.18),
      color: isDark ? warning : "#B45309",
    },
    tag: {
      backgroundColor: withOpacity("#14B8A6", isDark ? 0.24 : 0.16),
      color: isDark ? "#5EEAD4" : "#0F766E",
    },
    project: {
      backgroundColor: withOpacity(accent, isDark ? 0.26 : 0.14),
      color: accent,
    },
  };

  const parts = text.split(new RegExp(`(${TOKEN_PATTERN.source})`, "gi"));
  const baseStyle = { ...CAPTURE_FONT, color: primary };

  return (
    <RNText style={baseStyle}>
      {parts.map((part, index) => {
        const kind = index % 2 === 1 ? tokenKind(part, type) : null;
        return (
          <RNText
            key={`${index}-${part}`}
            style={kind ? { ...baseStyle, ...styles[kind] } : baseStyle}
          >
            {part}
          </RNText>
        );
      })}
    </RNText>
  );
}

const TRACK_START = 8 * 60;
const TRACK_END = 20 * 60;

function parseTimeMinutes(value: string | null | undefined): number | null {
  if (!value) return null;
  const parts = value.split(":").map(Number);
  if (parts.length < 2 || parts.some((part) => !Number.isFinite(part))) {
    return null;
  }
  const [hours, minutes] = parts;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function nextRoundedHour(now: Date) {
  const next = new Date(now);
  next.setHours(next.getHours() + 1, 0, 0, 0);
  return next;
}

function resolveTargetDate(
  parsed: ParsedQuickCapture,
  type: QuickCaptureType,
  now: Date,
): Date | null {
  if (type === "habit" || type === "note") return null;

  if (!parsed.date) return nextRoundedHour(now);

  const target = new Date(parsed.date);
  if (parsed.explicitTime) return target;

  if (!parsed.explicitDate) {
    target.setHours(9, 0, 0, 0);
    if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
    return target;
  }

  if (sameDay(target, now)) {
    if (type === "event") {
      const next = nextRoundedHour(now);
      if (sameDay(next, now)) return next;
      target.setHours(22, 30, 0, 0);
      return target;
    }
    if (now.getHours() < 18) {
      target.setHours(18, 0, 0, 0);
      return target;
    }
    const next = nextRoundedHour(now);
    if (sameDay(next, now)) return next;
    target.setHours(23, 0, 0, 0);
    return target;
  }

  target.setHours(9, 0, 0, 0);
  return target;
}

function CaptureTimeline({
  events,
  targetDate,
  isDark,
}: {
  events: QuickCaptureData["events"];
  targetDate: Date;
  isDark: boolean;
}) {
  const accent = getColor("accent", isDark);
  const eventColor = getColor("event", isDark);
  const border = getColor("border", isDark);
  const secondary = getColor("textSecondary", isDark);

  const pct = (minutes: number) =>
    ((Math.min(TRACK_END, Math.max(TRACK_START, minutes)) - TRACK_START) /
      (TRACK_END - TRACK_START)) *
    100;

  const dayEvents = events
    .filter((event) => eventOccursOnDate(event as Event, targetDate))
    .map((event) => {
      if (event.allDay) return { allDay: true as const, id: event.id };
      const start = parseTimeMinutes(event.startTime);
      const end = parseTimeMinutes(event.endTime);
      if (
        start === null ||
        end === null ||
        end <= start ||
        end <= TRACK_START ||
        start >= TRACK_END
      ) {
        return null;
      }
      return { allDay: false as const, id: event.id, start, end };
    })
    .filter(
      (
        value,
      ): value is
        | { allDay: true; id: string }
        | { allDay: false; id: string; start: number; end: number } =>
        Boolean(value),
    );

  const targetMinutes = targetDate.getHours() * 60 + targetDate.getMinutes();
  const markerPct = pct(targetMinutes);

  return (
    <View>
      <View
        className="h-16 rounded-card bg-surface border relative overflow-hidden"
        style={{ borderColor: border }}
      >
        {dayEvents.some((event) => event.allDay) ? (
          <View
            className="absolute rounded-pill"
            style={{
              left: 4,
              right: 4,
              top: 4,
              height: 3,
              backgroundColor: eventColor,
              opacity: 0.5,
            }}
          />
        ) : null}

        {dayEvents
          .filter(
            (
              event,
            ): event is { allDay: false; id: string; start: number; end: number } =>
              !event.allDay,
          )
          .map((event) => (
            <View
              key={event.id}
              className="absolute rounded-chip"
              style={{
                top: 10,
                bottom: 10,
                left: `${pct(event.start)}%`,
                width: `${Math.max(pct(event.end) - pct(event.start), 2)}%`,
                backgroundColor: eventColor,
                opacity: 0.55,
              }}
            />
          ))}

        <View
          className="absolute rounded-pill border-2 bg-surface items-center justify-center"
          style={{
            left: `${markerPct}%`,
            top: "50%",
            marginLeft: -12,
            marginTop: -12,
            width: 24,
            height: 24,
            borderColor: accent,
          }}
        >
          <View
            className="rounded-pill"
            style={{ width: 8, height: 8, backgroundColor: accent }}
          />
        </View>
      </View>
      <View className="flex-row justify-between mt-2 px-1">
        {["08", "11", "14", "17", "20"].map((label) => (
          <Text key={label} className="text-micro" style={{ color: secondary }}>
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

export default function QuickCapture() {
  const { isDark } = useTheme();
  const [now] = useState(() => new Date());
  const [type, setType] = useState<QuickCaptureType>("task");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [focused, setFocused] = useState(true);

  const [{ data, error: loadError, fetching }, reexecute] =
    useQuery<QuickCaptureData>({
      query: QuickCaptureDataDocument,
      requestPolicy: "network-only",
    });
  const [, createTask] = useMutation<
    { createTask: { id: string } },
    {
      title: string;
      dueAt: string;
      priority: number;
      projectId: string | null;
      areaId: string | null;
      tags: string[];
    }
  >(CreateTaskDocument);
  const [, createTag] = useMutation<
    { createTag: CaptureTag },
    { name: string }
  >(CreateTagDocument);
  const [, createEvent] = useMutation(CreateEventDocument);
  const [, createReminder] = useMutation(CreateReminderDocument);
  const [, createHabit] = useMutation(CreateHabitDocument);
  const [, createNote] = useMutation(CreateNoteDocument);
  const [, deleteTask] = useMutation(DeleteTaskDocument);
  const [, deleteEvent] = useMutation(DeleteEventDocument);
  const [, deleteReminder] = useMutation(DeleteReminderDocument);
  const [, deleteHabit] = useMutation(DeleteHabitDocument);
  const [, deleteNote] = useMutation(DeleteNoteDocument);

  const projects = useMemo(() => data?.projects ?? [], [data?.projects]);
  const parsed = useMemo(() => {
    const options =
      type === "task"
        ? {}
        : type === "event" || type === "reminder"
          ? { priority: false, tags: false }
          : { priority: false, tags: false, project: false, date: false, time: false };
    return parseQuickCapture(text, projects, now, options);
  }, [text, projects, now, type]);
  const targetDate = useMemo(
    () => resolveTargetDate(parsed, type, now),
    [parsed, type, now],
  );

  const noteLines = type === "note" ? text.trim().split(/\r?\n/) : [];
  const noteTitle = noteLines[0]?.trim() ?? "";
  const noteContent = noteLines.slice(1).join("\n").trim();
  const title = type === "note" ? noteTitle : parsed.title;
  const canSave = Boolean(title) && Boolean(data) && !saving;

  const handleUndo = async (captureType: QuickCaptureType, id: string) => {
    let hasError = false;
    if (captureType === "task") {
      const result = await deleteTask({ id });
      hasError = Boolean(result.error);
    } else if (captureType === "event") {
      const result = await deleteEvent({ id });
      hasError = Boolean(result.error);
    } else if (captureType === "reminder") {
      const result = await deleteReminder({ id });
      hasError = Boolean(result.error);
    } else if (captureType === "habit") {
      const result = await deleteHabit({ id });
      hasError = Boolean(result.error);
    } else {
      const result = await deleteNote({ id });
      hasError = Boolean(result.error);
    }
    toast(hasError ? "Could not undo" : "Undone");
  };

  const handleSave = async () => {
    if (!canSave || saving) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setLocalError("Add a title first.");
      return;
    }

    setLocalError(null);
    setSaving(true);

    try {
      const areas = data?.areas ?? [];
      const tags = data?.tags ?? [];
      const project = parsed.project;
      let createdId: string | null = null;

      if (type === "task") {
        if (!project && !areas.length) {
          throw new Error("Create an area first to save a task.");
        }

        const tagIds: string[] = [];
        for (const name of parsed.tagNames) {
          const existing = tags.find(
            (tag) => tag.name.toLowerCase() === name.toLowerCase(),
          );
          if (existing) {
            tagIds.push(existing.id);
            continue;
          }
          const result = await createTag({ name });
          if (result.error || !result.data?.createTag.id) {
            throw new Error(
              result.error?.message ?? `Could not create tag #${name}.`,
            );
          }
          tagIds.push(result.data.createTag.id);
        }

        const result = await createTask({
          title: cleanTitle,
          dueAt: (targetDate ?? nextRoundedHour(now)).toISOString(),
          priority: parsed.priority,
          projectId: project?.id ?? null,
          areaId: project ? null : (areas[0]?.id ?? null),
          tags: tagIds,
        });
        if (result.error || !result.data?.createTask.id) {
          throw new Error(result.error?.message ?? "Could not save task.");
        }
        createdId = result.data.createTask.id;
      } else if (type === "event") {
        const start = targetDate ?? nextRoundedHour(now);
        const end = new Date(start.getTime() + 60 * 60 * 1000);
        if (formatDateKey(end) !== formatDateKey(start)) {
          throw new Error("Choose an earlier start time for this event.");
        }
        const result = await createEvent({
          title: cleanTitle,
          note: null,
          date: formatDateKey(start),
          startTime: formatTimeKey(start),
          endTime: formatTimeKey(end),
          allDay: false,
          location: null,
          reminder: 15,
          repeat: "never",
          attendees: [],
          projectId: project?.id ?? null,
          areaId: project ? null : (areas[0]?.id ?? null),
        });
        if (result.error || !result.data?.createEvent?.id) {
          throw new Error(result.error?.message ?? "Could not save event.");
        }
        createdId = result.data.createEvent.id;
      } else if (type === "reminder") {
        const result = await createReminder({
          title: cleanTitle,
          note: null,
          remindAt: (targetDate ?? nextRoundedHour(now)).toISOString(),
          repeat: "never",
          projectId: project?.id ?? null,
        });
        if (result.error || !result.data?.createReminder?.id) {
          throw new Error(result.error?.message ?? "Could not save reminder.");
        }
        createdId = result.data.createReminder.id;
      } else if (type === "habit") {
        const result = await createHabit({
          title: cleanTitle,
          icon: "target",
          frequency: "daily",
          targetDays: [0, 1, 2, 3, 4, 5, 6],
          reminderTime: null,
          areaId: areas[0]?.id ?? null,
        });
        if (result.error || !result.data?.createHabit?.id) {
          throw new Error(result.error?.message ?? "Could not save habit.");
        }
        createdId = result.data.createHabit.id;
      } else {
        const result = await createNote({
          title: cleanTitle.slice(0, 255),
          content: noteContent,
          areaId: project?.areaId ?? areas[0]?.id ?? null,
        });
        if (result.error || !result.data?.createNote?.id) {
          throw new Error(result.error?.message ?? "Could not save note.");
        }
        createdId = result.data.createNote.id;
      }

      if (!createdId) {
        throw new Error("Could not save item.");
      }

      if (type !== "note") {
        await ensureNotificationPermission();
      }

      const savedId = createdId;
      const label = TYPES.find((item) => item.id === type)?.label ?? "Item";
      toast(`${label} saved`, {
        actionLabel: "Undo",
        onAction: () => handleUndo(type, savedId),
      });
      router.back();
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Could not save this item.",
      );
    } finally {
      setSaving(false);
    }
  };

  const accent = getColor("accent", isDark);
  const primary = getColor("textPrimary", isDark);
  const surface = getColor("surface", isDark);
  const textSecondary = getColor("textSecondary", isDark);
  const priorityColor = PRIORITY_COLORS[parsed.priority] ?? PRIORITY_COLORS[2];

  const showDateMeta =
    (type === "task" || type === "event" || type === "reminder") &&
    targetDate !== null;
  const showProject = type !== "habit" && type !== "note" && parsed.project;
  const showTags = type === "task" && parsed.tagNames.length > 0;
  const hasChips =
    Boolean(text.trim()) &&
    (showDateMeta || showProject || showTags || type === "task");

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          className={`rounded-card border-2 bg-surface px-4 py-3 ${
            focused ? "border-accent" : "border-border"
          }`}
        >
          <View className="relative min-h-16">
            <TextInput
              autoFocus
              multiline
              placeholder="Capture anything..."
              placeholderTextColor={textSecondary}
              value={text}
              onChangeText={(value) => {
                setText(value);
                if (localError) setLocalError(null);
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              textAlignVertical="top"
              underlineColorAndroid="transparent"
              selectionColor={withOpacity(accent, 0.3)}
              cursorColor={accent}
              scrollEnabled={false}
              style={[
                CAPTURE_FONT,
                { minHeight: 64, padding: 0, color: text ? surface : primary },
              ]}
            />
            {text ? (
              <View
                pointerEvents="none"
                className="absolute top-0 left-0 right-0"
              >
                <CaptureHighlightText text={text} type={type} isDark={isDark} />
              </View>
            ) : null}
          </View>
        </View>

        {localError ? (
          <Text className="text-danger text-caption mt-2">{localError}</Text>
        ) : null}

        {hasChips ? (
          <Animated.View entering={revealUp()}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mt-4"
              contentContainerStyle={{ gap: 8, alignItems: "center" }}
            >
              {showDateMeta && targetDate ? (
                <Chip
                  size="lg"
                  icon={Clock}
                  iconColor={primary}
                  label={formatCaptureDateChip(targetDate, now)}
                />
              ) : null}
              {showProject && parsed.project ? (
                <Chip
                  size="lg"
                  colorDot={parsed.project.color ?? accent}
                  label={parsed.project.title}
                />
              ) : null}
              {showTags
                ? parsed.tagNames.map((name) => (
                    <Chip key={name} size="lg" label={`#${name}`} />
                  ))
                : null}
              {type === "task" ? (
                <Chip
                  size="lg"
                  icon={Flag}
                  iconColor={priorityColor}
                  label={`P${parsed.priority}`}
                  style={{ borderColor: priorityColor }}
                />
              ) : null}
            </ScrollView>
          </Animated.View>
        ) : null}

        <Animated.View
          entering={revealUp(40)}
          className="mt-4 flex-row rounded-card p-1"
          style={{ backgroundColor: withOpacity(textSecondary, 0.1) }}
        >
          {TYPES.map((item) => {
            const selected = item.id === type;
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  setType(item.id);
                  setLocalError(null);
                }}
                className={`flex-1 h-11 rounded-chip items-center justify-center active:opacity-70 ${
                  selected ? "bg-accent" : ""
                }`}
              >
                <Text
                  weight={selected ? "semibold" : "medium"}
                  className={`text-caption ${
                    selected ? "text-on-accent" : "text-text-secondary"
                  }`}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </Animated.View>

        {loadError && !data ? (
          <View className="mt-5 items-center">
            <Text className="text-danger text-caption text-center">
              Could not load your tags and projects.
            </Text>
            <Pressable
              onPress={() => reexecute({ requestPolicy: "network-only" })}
              className="mt-2 px-4 py-2 rounded-card border border-border bg-surface active:opacity-60"
            >
              <Text weight="semibold" className="text-caption text-accent">
                Try again
              </Text>
            </Pressable>
          </View>
        ) : null}

        {fetching && !data ? (
          <View className="mt-5 items-center">
            <ActivityIndicator color={accent} />
          </View>
        ) : null}

        {!fetching && data ? (
          <Animated.View entering={revealUp(80)}>
            <Text
              weight="medium"
              className="text-body mt-4"
              style={{ color: textSecondary }}
            >
              {targetDate
                ? formatCaptureLanding(targetDate, type, now)
                : formatCaptureLanding(new Date(), type, now)}
            </Text>

            {targetDate ? (
              <View className="mt-2">
                <CaptureTimeline
                  events={data.events}
                  targetDate={targetDate}
                  isDark={isDark}
                />
              </View>
            ) : null}

            <Pressable
              onPress={handleSave}
              disabled={!canSave}
              className={`mt-6 h-14 rounded-card items-center justify-center active:opacity-80 ${
                canSave ? "bg-accent" : "bg-accent opacity-50"
              }`}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text weight="semibold" className="text-body text-on-accent">
                  Save {TYPES.find((item) => item.id === type)?.label.toLowerCase()}
                </Text>
              )}
            </Pressable>
          </Animated.View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
