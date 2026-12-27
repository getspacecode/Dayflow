import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  TouchableWithoutFeedback,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "urql";
import { Clock, MapPin, Sun, Trash2, Users } from "lucide-react-native";

import {
  AreaPicker,
  Group,
  Input,
  ModalHeader,
  ProjectSelector,
  RepeatSelector,
  ReminderSelector,
  Switch,
  Text,
} from "@/components";
import DateTimePicker from "@/components/selectors/DateTimePicker";
import {
  CreateEventDocument,
  DeleteEventDocument,
  Event,
  EventMutationData,
  EventMutationVars,
  EventQuery,
  UpdateEventDocument,
} from "@/api/event";
import { getColor } from "@/data/colors";
import { ensureNotificationPermission } from "@/data/notifications";
import { toDateInput, toTimeInput } from "@/utils/events";

type EventForm = {
  title: string;
  note: string;
  allDay: boolean;
  start: Date;
  end: Date;
  location: string;
  attendeesText: string;
  reminder: number | null;
  repeat: string;
  projectId: string | null;
  areaId: string | null;
};

function createDefaultForm(dateParam?: string): EventForm {
  const start = new Date();
  start.setSeconds(0, 0);
  start.setMinutes(0);
  start.setHours(start.getHours() + 1);

  if (dateParam) {
    const [year, month, day] = dateParam.split("-").map(Number);
    if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
      const selected = new Date(year, month - 1, day, 9, 0, 0, 0);
      if (!Number.isNaN(selected.getTime())) {
        const now = new Date();
        if (
          selected.getFullYear() === now.getFullYear() &&
          selected.getMonth() === now.getMonth() &&
          selected.getDate() === now.getDate() &&
          selected.getTime() <= now.getTime()
        ) {
          start.setTime(now.getTime());
          start.setSeconds(0, 0);
          start.setMinutes(0);
          start.setHours(now.getHours() + 1);
        } else {
          start.setTime(selected.getTime());
        }
      }
    }
  }

  const end = new Date(start.getTime() + 60 * 60 * 1000);

  return {
    title: "",
    note: "",
    allDay: false,
    start,
    end,
    location: "",
    attendeesText: "",
    reminder: 15,
    repeat: "never",
    projectId: null,
    areaId: null,
  };
}

function formFromEvent(event: Event): EventForm {
  const start = new Date(`${event.date}T${event.startTime}:00`);
  const end = new Date(`${event.date}T${event.endTime}:00`);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const safeEnd = Number.isNaN(end.getTime())
    ? new Date(safeStart.getTime() + 60 * 60 * 1000)
    : end;

  return {
    title: event.title,
    note: event.note ?? "",
    allDay: event.allDay,
    start: safeStart,
    end: safeEnd,
    location: event.location ?? "",
    attendeesText: event.attendees.map((attendee) => attendee.name).join(", "),
    reminder: event.reminder ?? null,
    repeat: event.repeat ?? "never",
    projectId: event.projectId ?? null,
    areaId: event.areaId ?? null,
  };
}

export default function AddEvent() {
  const { id, date } = useLocalSearchParams<{ id?: string; date?: string }>();
  const isEditing = Boolean(id);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const accentColor = getColor("accent", isDark);
  const secondaryColor = getColor("textSecondary", isDark);

  const [data, setData] = useState<EventForm>(() =>
    createDefaultForm(date),
  );
  const [loadedExisting, setLoadedExisting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const initialized = useRef(false);

  const [
    { data: eventData, fetching: eventFetching, error: eventError },
    reexecuteEvent,
  ] = useQuery<{ event: Event | null }>({
    query: EventQuery,
    variables: { id },
    pause: !id,
    requestPolicy: "network-only",
  });

  const [{ fetching: creating, error: createError }, createEvent] = useMutation<
    EventMutationData,
    EventMutationVars
  >(CreateEventDocument);
  const [{ fetching: updating, error: updateError }, updateEvent] = useMutation<
    EventMutationData,
    EventMutationVars
  >(UpdateEventDocument);
  const [{ fetching: deleting, error: deleteError }, deleteEvent] = useMutation<
    { deleteEvent: boolean },
    { id: string }
  >(DeleteEventDocument);

  const existingEvent = eventData?.event ?? null;

  useEffect(() => {
    if (!isEditing || !existingEvent || initialized.current) return;
    initialized.current = true;
    setData(formFromEvent(existingEvent));
    setLoadedExisting(true);
  }, [isEditing, existingEvent]);

  const updateStart = (next: Date | null) => {
    if (!next) return;
    setLocalError(null);
    setData((prev) => {
      const end = new Date(prev.end);
      if (end.getTime() <= next.getTime()) {
        end.setTime(next.getTime() + 60 * 60 * 1000);
      }
      return { ...prev, start: next, end };
    });
  };

  const updateEnd = (next: Date | null) => {
    if (!next) return;
    setLocalError(null);
    setData((prev) => ({ ...prev, end: next }));
  };

  const toggleAllDay = (allDay: boolean) => {
    setLocalError(null);
    setData((prev) => {
      const start = new Date(prev.start);
      const end = new Date(prev.start);
      if (allDay) {
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 0, 0);
      } else {
        start.setHours(9, 0, 0, 0);
        end.setHours(10, 0, 0, 0);
      }
      return { ...prev, allDay, start, end };
    });
  };

  const startDate = toDateInput(data.start);
  const startTime = data.allDay ? "00:00" : toTimeInput(data.start);
  const endTime = data.allDay ? "23:59" : toTimeInput(data.end);
  const invalidTime = !data.allDay && endTime <= startTime;
  const canSave =
    Boolean(data.title.trim()) && !invalidTime && !creating && !updating;

  const handleSave = async () => {
    if (!canSave || !data.title.trim()) return;

    if (!data.allDay && data.end.getTime() <= data.start.getTime()) {
      setLocalError("End time must be after start time.");
      return;
    }

    const attendees = data.attendeesText
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);

    const variables: EventMutationVars = {
      title: data.title.trim(),
      note: data.note.trim() ? data.note.trim() : null,
      date: startDate,
      startTime,
      endTime,
      allDay: data.allDay,
      location: data.location.trim() ? data.location.trim() : null,
      reminder: data.reminder,
      repeat: data.repeat,
      attendees,
      projectId: data.projectId,
      areaId: data.areaId,
    };

    if (isEditing && id) {
      const result = await updateEvent({ ...variables, id });
      if (result.error || !result.data?.updateEvent) {
        setLocalError(result.error?.message ?? "Could not update event.");
        return;
      }
    } else {
      const result = await createEvent(variables);
      if (result.error || !result.data?.createEvent) {
        setLocalError(result.error?.message ?? "Could not create event.");
        return;
      }
    }

    await ensureNotificationPermission();
    router.back();
  };

  const performDelete = async () => {
    if (!id) return;
    const result = await deleteEvent({ id });
    if (result.error) {
      setLocalError(result.error.message);
      return;
    }
    router.dismissTo("/(tabs)/events" as any);
  };

  const confirmDelete = () => {
    Alert.alert("Delete event", "This event will be permanently deleted.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: performDelete },
    ]);
  };

  const mutationError = createError ?? updateError ?? deleteError;

  if (isEditing && !loadedExisting) {
    if (eventFetching) {
      return (
        <SafeAreaView className="flex-1 bg-bg items-center justify-center">
          <ActivityIndicator color={accentColor} />
        </SafeAreaView>
      );
    }

    if (!existingEvent) {
      return (
        <SafeAreaView className="flex-1 bg-bg">
          <ModalHeader title="Edit event" onCancel={() => router.back()} />
          <View className="flex-1 items-center justify-center px-4">
            <Text weight="semibold" className="text-h2 text-text-primary">
              Event not found
            </Text>
            {eventError ? (
              <>
                <Text className="text-danger text-caption mt-2">
                  {eventError.message}
                </Text>
                <Pressable
                  onPress={() =>
                    reexecuteEvent({ requestPolicy: "network-only" })
                  }
                  className="mt-3 px-4 py-2 rounded-chip bg-accent"
                >
                  <Text weight="semibold" className="text-caption text-on-accent">
                    Retry
                  </Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </SafeAreaView>
      );
    }
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="bg-bg flex-1">
        <ModalHeader
          title={isEditing ? "Edit event" : "New event"}
          onSave={handleSave}
          onCancel={() => router.back()}
          isSaving={creating || updating}
          disabled={!canSave}
        />

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {localError || mutationError ? (
            <Text className="text-danger text-caption mb-3">
              {localError ?? mutationError?.message}
            </Text>
          ) : null}

          <Animated.View entering={FadeInDown.duration(300)}>
            <Input
              placeholder="Title"
              value={data.title}
              onChangeText={(title) => setData((prev) => ({ ...prev, title }))}
              textClassName="text-body"
              weight="semibold"
            />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(50).duration(300)}>
            <Group className="mt-4">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3">
                  <Sun size={20} color={secondaryColor} />
                  <Text className="text-body text-text-primary">All day</Text>
                </View>
                <Switch value={data.allDay} onValueChange={toggleAllDay} />
              </View>
              <DateTimePicker
                label="Starts"
                date={data.start}
                onDateChange={updateStart}
                icon={Clock}
              />
              <DateTimePicker
                label="Ends"
                date={data.end}
                onDateChange={updateEnd}
                icon={Clock}
              />
            </Group>
          </Animated.View>

          {invalidTime ? (
            <Text className="text-danger text-caption mt-2">
              End time must be after start time.
            </Text>
          ) : null}

          <Animated.View
            entering={FadeInDown.delay(100).duration(300)}
            className="mt-4"
          >
            <Group>
              <ProjectSelector
                defaultValue={data.projectId}
                autoSelectFirst={false}
                onSelect={(projectId) =>
                  setData((prev) => ({
                    ...prev,
                    projectId,
                    areaId: projectId ? null : prev.areaId,
                  }))
                }
              />
              {!data.projectId ? (
                <AreaPicker
                  defaultValue={data.areaId}
                  autoSelectFirst={false}
                  allowNone
                  onSelect={(areaId) =>
                    setData((prev) => ({ ...prev, areaId }))
                  }
                />
              ) : null}
            </Group>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(125).duration(300)}
            className="mt-4 gap-3"
          >
            <Input
              placeholder="Add location"
              icon={MapPin}
              value={data.location}
              onChangeText={(location) =>
                setData((prev) => ({ ...prev, location }))
              }
            />
            <Input
              placeholder="Add attendees"
              icon={Users}
              value={data.attendeesText}
              onChangeText={(attendeesText) =>
                setData((prev) => ({ ...prev, attendeesText }))
              }
            />
            {data.attendeesText.trim() ? (
              <Text className="text-text-secondary text-caption">
                Separate multiple attendees with commas.
              </Text>
            ) : null}
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(150).duration(300)}
            className="mt-4"
          >
            <Input
              multiline
              placeholder="Add notes"
              numberOfLines={4}
              textAlignVertical="top"
              value={data.note}
              onChangeText={(note) => setData((prev) => ({ ...prev, note }))}
            />
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(200).duration(300)}
            className="mt-4"
          >
            <Group>
              <ReminderSelector
                defaultValue={data.reminder}
                onSelect={(reminder) =>
                  setData((prev) => ({ ...prev, reminder }))
                }
              />
              <RepeatSelector
                defaultValue={data.repeat}
                onSelect={(repeat) => setData((prev) => ({ ...prev, repeat }))}
              />
            </Group>
          </Animated.View>

          {isEditing ? (
            <Animated.View entering={FadeInDown.delay(250).duration(300)}>
              <Pressable
                onPress={confirmDelete}
                disabled={deleting}
                className={`mt-6 h-14 rounded-card bg-danger/10 flex-row items-center justify-center gap-2 active:opacity-70 ${
                  deleting ? "opacity-50" : ""
                }`}
              >
                <Trash2 size={20} color={getColor("danger", isDark)} />
                <Text weight="semibold" className="text-body text-danger">
                  {deleting ? "Deleting..." : "Delete event"}
                </Text>
              </Pressable>
            </Animated.View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
