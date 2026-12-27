import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealDown, revealSide, revealUp, revealZoom } from "@/utils/animations";
import { router } from "expo-router";
import { useMutation, useQuery } from "urql";
import {
  Bell,
  Check,
  ChevronRight,
  Clock,
  Plus,
  Search,
  Sun,
  Target,
} from "lucide-react-native";

import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { toast } from "@/components/ui/Toast";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import { projectIcons } from "@/data/icons";
import { Event, EventsQuery } from "@/api/event";
import { Task, TasksQuery } from "@/api/task";
import {
  Habit,
  HabitsQuery,
  ToggleHabitCheckinDocument,
} from "@/api/habit";
import { Reminder, RemindersQuery } from "@/api/reminder";
import {
  AppNotification,
  NotificationsQuery,
} from "@/api/notifications";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  eventOccursOnDate,
  formatMinutesAsTime,
  toCalendarDateKey,
} from "@/utils/calendar";
import { toDateKey } from "@/utils/habits";

const DAY_MS = 24 * 60 * 60 * 1000;
const TRACK_START = 8 * 60;
const TRACK_END = 20 * 60;

function parseTimeMinutes(value: string | null | undefined): number | null {
  if (!value) return null;
  const parts = value.split(":").map(Number);
  if (parts.length < 2) return null;
  const [hours, minutes] = parts;
  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

function formatEventDuration(
  event: Pick<Event, "allDay" | "startTime" | "endTime">,
): string | null {
  if (event.allDay) return null;
  const start = parseTimeMinutes(event.startTime);
  const end = parseTimeMinutes(event.endTime);
  if (start === null || end === null || end <= start) return null;
  const total = end - start;
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours} h`;
  return `${hours} h ${mins} min`;
}

function eventSubtitle(event: Event): string {
  return (
    event.location?.trim() ||
    event.project?.title ||
    event.area?.name ||
    ""
  );
}

function taskDueMinutes(task: Task): number | null {
  const date = new Date(task.dueAt);
  if (Number.isNaN(date.getTime())) return null;
  const hours = date.getHours();
  const minutes = date.getMinutes();
  if (hours === 0 && minutes === 0) return null;
  return hours * 60 + minutes;
}

function formatTaskTime(task: Task): string | null {
  const minutes = taskDueMinutes(task);
  if (minutes === null) return null;
  return formatMinutesAsTime(minutes);
}

function formatOverdue(value: string | Date): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Overdue";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDay = new Date(date);
  dueDay.setHours(0, 0, 0, 0);
  const diff = Math.round((dueDay.getTime() - today.getTime()) / DAY_MS);
  if (diff === -1) return "Due yesterday";
  return `Due ${date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  })}`;
}

function formatInMinutes(minutes: number): string {
  const rounded = Math.max(1, Math.round(minutes));
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) return `in ${mins} min`;
  if (mins === 0) return `in ${hours} h`;
  return `in ${hours} h ${mins} min`;
}

function largestFreeGap(
  events: Event[],
): { start: number; end: number } | null {
  const intervals = events
    .filter((event) => !event.allDay)
    .map((event) => {
      const start = parseTimeMinutes(event.startTime);
      const end = parseTimeMinutes(event.endTime);
      if (start === null || end === null || end <= start) return null;
      const clampedStart = Math.max(TRACK_START, Math.min(TRACK_END, start));
      const clampedEnd = Math.max(
        clampedStart,
        Math.min(TRACK_END, end),
      );
      if (clampedEnd <= clampedStart) return null;
      return { start: clampedStart, end: clampedEnd };
    })
    .filter((interval): interval is { start: number; end: number } =>
      Boolean(interval),
    )
    .sort((a, b) => a.start - b.start);

  let cursor = TRACK_START;
  let best: { start: number; end: number } | null = null;
  const consider = (start: number, end: number) => {
    if (end - start < 60) return;
    if (!best || end - start > best.end - best.start) {
      best = { start, end };
    }
  };

  for (const interval of intervals) {
    consider(cursor, interval.start);
    cursor = Math.max(cursor, interval.end);
  }
  consider(cursor, TRACK_END);

  return best;
}

function TodayHabitButton({
  habit,
  todayKey,
  isDark,
  onChanged,
}: {
  habit: Habit;
  todayKey: string;
  isDark: boolean;
  onChanged: () => void;
}) {
  const habitColor = getColor("habit", isDark);
  const primary = getColor("textPrimary", isDark);
  const checked = habit.checkins.some((checkin) => checkin.date === todayKey);
  const [state, toggleCheckin] = useMutation<
    { toggleHabitCheckin: Habit },
    { id: string; date: string }
  >(ToggleHabitCheckinDocument);
  const Icon = projectIcons.find((icon) => icon.id === habit.icon)?.icon ?? Target;
  const busy = state.fetching;

  const handlePress = async () => {
    if (busy) return;
    const result = await toggleCheckin({ id: habit.id, date: todayKey });
    if (result.error) {
      toast("Could not update check-in");
      return;
    }
    toast(checked ? "Check-in removed" : "Checked in for today");
    onChanged();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={busy}
      className="items-center active:opacity-70"
      style={{ width: 72, opacity: busy ? 0.5 : 1 }}
    >
      <View
        className="items-center justify-center overflow-hidden"
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          borderWidth: 2,
          borderColor: withOpacity(habitColor, checked ? 0.8 : 0.4),
        }}
      >
        <View
          key={checked ? "checked" : "unchecked"}
          className="items-center justify-center overflow-hidden"
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: checked ? habitColor : "transparent",
          }}
        >
          {checked ? (
            <Check size={24} color="#FFFFFF" strokeWidth={3} />
          ) : (
            <Icon size={24} color={primary} />
          )}
        </View>
      </View>
      <Text
        className="text-caption text-text-secondary mt-2 text-center"
        numberOfLines={1}
      >
        {habit.title}
      </Text>
    </Pressable>
  );
}

function TodayTimeline({
  events,
  tasks,
  reminders,
  isDark,
}: {
  events: Event[];
  tasks: Task[];
  reminders: Reminder[];
  isDark: boolean;
}) {
  const accent = getColor("accent", isDark);
  const eventColor = getColor("event", isDark);
  const taskColor = getColor("task", isDark);
  const reminderColor = getColor("reminder", isDark);
  const border = getColor("border", isDark);
  const secondary = getColor("textSecondary", isDark);
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const gap = events.length > 0 ? largestFreeGap(events) : null;

  const pct = (minutes: number): number => {
    const clamped = Math.min(TRACK_END, Math.max(TRACK_START, minutes));
    return ((clamped - TRACK_START) / (TRACK_END - TRACK_START)) * 100;
  };

  return (
    <View className="bg-surface border border-border rounded-card p-4">
      <View className="h-14 rounded-card bg-bg border border-border relative overflow-hidden">
        {gap ? (
          <View
            className="absolute top-2 bottom-2 rounded-chip items-center justify-center"
            style={{
              left: `${pct(gap.start)}%`,
              width: `${Math.max(pct(gap.end) - pct(gap.start), 2)}%`,
              borderWidth: 1,
              borderStyle: "dashed",
              borderColor: border,
            }}
          >
            <Text className="text-caption text-text-secondary">free</Text>
          </View>
        ) : null}

        {events.some((event) => event.allDay) ? (
          <View
            className="absolute rounded-pill"
            style={{
              left: 4,
              right: 4,
              top: 3,
              height: 3,
              backgroundColor: eventColor,
              opacity: 0.5,
            }}
          />
        ) : null}

        {events
          .filter((event) => !event.allDay)
          .map((event) => {
            const start = parseTimeMinutes(event.startTime);
            const end = parseTimeMinutes(event.endTime);
            if (start === null || end === null || end <= start) return null;
            if (end <= TRACK_START || start >= TRACK_END) return null;
            const left = pct(start);
            const width = Math.max(pct(end) - left, 2);
            return (
              <View
                key={event.id}
                className="absolute rounded-chip"
                style={{
                  top: 7,
                  bottom: 7,
                  left: `${left}%`,
                  width: `${width}%`,
                  backgroundColor: eventColor,
                }}
              />
            );
          })}

        {tasks.map((task) => {
          const minutes = taskDueMinutes(task);
          if (
            minutes === null ||
            minutes < TRACK_START ||
            minutes > TRACK_END
          ) {
            return null;
          }
          return (
            <View
              key={task.id}
              className="absolute rounded-pill border-2 bg-surface"
              style={{
                left: `${pct(minutes)}%`,
                top: "50%",
                marginLeft: -6,
                marginTop: -6,
                width: 12,
                height: 12,
                borderColor: taskColor,
              }}
            />
          );
        })}

        {reminders.map((reminder) => {
          const remindAt = new Date(reminder.remindAt);
          if (Number.isNaN(remindAt.getTime())) return null;
          const minutes = remindAt.getHours() * 60 + remindAt.getMinutes();
          if (minutes < TRACK_START || minutes > TRACK_END) return null;
          return (
            <View
              key={reminder.id}
              className="absolute rounded-xs"
              style={{
                left: `${pct(minutes)}%`,
                top: "50%",
                marginLeft: -5,
                marginTop: -5,
                width: 10,
                height: 10,
                backgroundColor: reminderColor,
                transform: [{ rotate: "45deg" }],
              }}
            />
          );
        })}

        {nowMinutes >= TRACK_START && nowMinutes <= TRACK_END ? (
          <View
            className="absolute top-0 bottom-0"
            style={{
              left: `${pct(nowMinutes)}%`,
              width: 2,
              marginLeft: -1,
              backgroundColor: accent,
            }}
          >
            <View
              className="absolute rounded-pill"
              style={{
                left: -3,
                top: 0,
                width: 8,
                height: 8,
                backgroundColor: accent,
              }}
            />
          </View>
        ) : null}
      </View>

      <View className="flex-row justify-between mt-2 px-1">
        {["08", "11", "14", "17", "20"].map((label) => (
          <Text key={label} className="text-micro text-text-secondary" style={{ color: secondary }}>
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

export default function TodayScreen() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const danger = getColor("danger", isDark);
  const eventColor = getColor("event", isDark);
  const border = getColor("border", isDark);
  const secondary = getColor("textSecondary", isDark);

  const [{ data: eventsData, error: eventsError, fetching: eventsFetching }, reexecuteEvents] =
    useQuery<{ events: Event[] }>({
      query: EventsQuery,
      requestPolicy: "network-only",
    });
  const [{ data: tasksData, error: tasksError, fetching: tasksFetching }, reexecuteTasks] =
    useQuery<{ tasks: Task[] }>({
      query: TasksQuery,
      requestPolicy: "network-only",
    });
  const [{ data: habitsData, error: habitsError, fetching: habitsFetching }, reexecuteHabits] =
    useQuery<{ habits: Habit[] }>({
      query: HabitsQuery,
      requestPolicy: "network-only",
    });
  const [{ data: remindersData, error: remindersError, fetching: remindersFetching }, reexecuteReminders] =
    useQuery<{ reminders: Reminder[] }>({
      query: RemindersQuery,
      requestPolicy: "network-only",
    });
  const [{ data: notificationsData }, reexecuteNotifications] = useQuery<{
    notifications: AppNotification[];
  }>({
    query: NotificationsQuery,
    requestPolicy: "network-only",
  });

  useFocusRefresh(reexecuteEvents);
  useFocusRefresh(reexecuteTasks);
  useFocusRefresh(reexecuteHabits);
  useFocusRefresh(reexecuteReminders);
  useFocusRefresh(reexecuteNotifications);

  const queryError =
    eventsError ?? tasksError ?? habitsError ?? remindersError ?? null;
  const hasAnyData = Boolean(
    eventsData || tasksData || habitsData || remindersData,
  );
  const loadError = hasAnyData ? null : queryError;
  const partialError = hasAnyData ? queryError : null;
  const retryAll = () => {
    reexecuteEvents({ requestPolicy: "network-only" });
    reexecuteTasks({ requestPolicy: "network-only" });
    reexecuteHabits({ requestPolicy: "network-only" });
    reexecuteReminders({ requestPolicy: "network-only" });
    reexecuteNotifications({ requestPolicy: "network-only" });
  };

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const todayCalendarKey = toCalendarDateKey(now);
  const todayHabitKey = toDateKey(now);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfTomorrow = new Date(startOfToday);
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

  const allTasks = tasksData?.tasks ?? [];
  const activeTasks = allTasks.filter((task) => !task.completed);
  const overdueTasks = activeTasks
    .filter((task) => {
      const due = new Date(task.dueAt);
      return !Number.isNaN(due.getTime()) && due < startOfToday;
    })
    .sort(
      (a, b) =>
        new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
    );
  const todayTasks = activeTasks
    .filter((task) => {
      const due = new Date(task.dueAt);
      return (
        !Number.isNaN(due.getTime()) &&
        due >= startOfToday &&
        due < startOfTomorrow
      );
    })
    .sort(
      (a, b) =>
        new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
    );

  const todayEvents = (eventsData?.events ?? [])
    .filter((event) => eventOccursOnDate(event, now))
    .slice()
    .sort((a, b) => {
      if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
      return (a.startTime ?? "").localeCompare(b.startTime ?? "");
    });

  const todayReminders = (remindersData?.reminders ?? []).filter(
    (reminder) =>
      !reminder.completed &&
      toCalendarDateKey(new Date(reminder.remindAt)) === todayCalendarKey,
  );

  const allHabits = habitsData?.habits ?? [];
  const doneHabits = allHabits.filter((habit) =>
    habit.checkins.some((checkin) => checkin.date === todayHabitKey),
  ).length;

  const nextEvent = todayEvents
    .filter((event) => !event.allDay)
    .map((event) => ({
      event,
      start: parseTimeMinutes(event.startTime),
    }))
    .filter(
      (item): item is { event: Event; start: number } =>
        item.start !== null && item.start > nowMinutes,
    )
    .sort((a, b) => a.start - b.start)[0];

  const hasDayContent =
    todayEvents.length > 0 ||
    todayTasks.length > 0 ||
    overdueTasks.length > 0;
  const gap = todayEvents.length > 0 ? largestFreeGap(todayEvents) : null;
  const summary =
    todayEvents.length === 0 && todayTasks.length === 0
      ? "Nothing planned yet."
      : `${todayEvents.length} ${
          todayEvents.length === 1 ? "event" : "events"
        }, ${todayTasks.length} ${
          todayTasks.length === 1 ? "task" : "tasks"
        }.${gap ? ` No events ${formatMinutesAsTime(gap.start)} to ${formatMinutesAsTime(gap.end)}.` : ""}`;

  const isLoading =
    (eventsFetching && !eventsData) ||
    (tasksFetching && !tasksData) ||
    (habitsFetching && !habitsData) ||
    (remindersFetching && !remindersData);

  const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
  const month = now.toLocaleDateString("en-US", { month: "long" });
  const unreadNotifications = (notificationsData?.notifications ?? []).filter(
    (notification) => !notification.readAt,
  ).length;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1">
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={accent} />
          </View>
        ) : loadError ? (
          <View className="flex-1 justify-center">
            <ErrorState
              message="We couldn't load your day. Check your connection and try again."
              onRetry={retryAll}
            />
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 16, paddingBottom: 116 }}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              entering={revealDown()}
              className="flex-row items-start justify-between gap-3"
            >
              <View className="flex-1">
                <Text weight="bold" className="text-display text-text-primary">
                  {weekday}
                </Text>
                <Text className="text-h2 text-text-secondary mt-1">
                  {now.getDate()} {month}
                </Text>
                <Text className="text-body text-text-primary mt-3">
                  {summary}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={() => router.push("/(modals)/search")}
                  className="w-11 h-11 rounded-pill border border-border bg-surface items-center justify-center active:opacity-60"
                >
                  <Search size={20} color={getColor("textPrimary", isDark)} />
                </Pressable>
                <Pressable
                  onPress={() => router.push("/(modals)/notifications")}
                  className="w-11 h-11 rounded-pill border border-border bg-surface items-center justify-center active:opacity-60"
                >
                  <Bell size={20} color={getColor("textPrimary", isDark)} />
                  {unreadNotifications > 0 ? (
                    <View
                      className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-pill bg-accent items-center justify-center"
                    >
                      <Text
                        weight="semibold"
                        className="text-on-accent"
                        style={{ fontSize: 10 }}
                      >
                        {unreadNotifications > 9 ? "9+" : unreadNotifications}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              </View>
            </Animated.View>

            {partialError ? (
              <Pressable
                onPress={retryAll}
                className="mt-4 rounded-card px-4 py-3 active:opacity-70"
                style={{
                  backgroundColor: withOpacity(danger, 0.08),
                  borderWidth: 1,
                  borderColor: withOpacity(danger, 0.3),
                }}
              >
                <Text className="text-caption text-danger">
                  Some items failed to load. Tap to try again.
                </Text>
              </Pressable>
            ) : null}

            <Animated.View entering={revealZoom(50)} className="mt-4">
              <TodayTimeline
                events={todayEvents}
                tasks={todayTasks}
                reminders={todayReminders}
                isDark={isDark}
              />
            </Animated.View>

            {overdueTasks.length > 0 ? (
              <Animated.View entering={revealSide(80, "right")} className="mt-6">
                <View className="flex-row items-center justify-between mb-3">
                  <Text weight="semibold" className="text-h2 text-text-primary">
                    Overdue
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {overdueTasks.length} carried over
                  </Text>
                </View>
                <View className="gap-3">
                  {overdueTasks.map((task) => (
                    <Pressable
                      key={task.id}
                      onPress={() =>
                        task.id
                          ? router.push(`/task/${task.id}` as any)
                          : undefined
                      }
                      className="flex-row items-center gap-3 rounded-card px-4 py-3 active:opacity-70"
                      style={{
                        backgroundColor: withOpacity(danger, 0.07),
                        borderWidth: 1,
                        borderColor: withOpacity(danger, 0.35),
                      }}
                    >
                      <View
                        className="w-6 h-6 rounded-pill border-2"
                        style={{ borderColor: secondary }}
                      />
                      <View className="flex-1">
                        <Text
                          weight="medium"
                          className="text-body text-text-primary"
                        >
                          {task.title}
                        </Text>
                        <View className="flex-row items-center gap-1.5 mt-1">
                          <Clock size={14} color={danger} />
                          <Text className="text-caption text-text-secondary">
                            {formatOverdue(task.dueAt)}
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  ))}
                </View>
              </Animated.View>
            ) : null}

            {todayEvents.length > 0 ? (
              <Animated.View entering={revealUp(110)} className="mt-6">
                <View className="flex-row items-center justify-between mb-3">
                  <Text weight="semibold" className="text-h2 text-text-primary">
                    Events today
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {todayEvents.length}
                  </Text>
                </View>
                {todayEvents.map((event, index) => {
                  const duration = formatEventDuration(event);
                  const subtitle = eventSubtitle(event);
                  return (
                    <Pressable
                      key={event.id}
                      onPress={() => router.push(`/event/${event.id}` as any)}
                      className="flex-row active:opacity-70"
                    >
                      <View className="w-14 pr-3">
                        <Text
                          weight="semibold"
                          className="text-caption text-text-primary"
                        >
                          {event.allDay ? "All day" : event.startTime}
                        </Text>
                        {duration ? (
                          <Text className="text-micro text-text-secondary mt-0.5">
                            {duration}
                          </Text>
                        ) : null}
                      </View>
                      <View className="w-4 items-center mr-3">
                        <View
                          className="w-px"
                          style={{
                            height: index === 0 ? 12 : 18,
                            backgroundColor: border,
                          }}
                        />
                        <View
                          className="w-1 h-5 rounded-pill"
                          style={{ backgroundColor: eventColor }}
                        />
                        <View
                          className="w-px flex-1"
                          style={{ backgroundColor: border, minHeight: 10 }}
                        />
                      </View>
                      <View className="flex-1 pb-4">
                        <Text
                          weight="medium"
                          className="text-body text-text-primary"
                        >
                          {event.title}
                        </Text>
                        {subtitle ? (
                          <Text className="text-caption text-text-secondary mt-1">
                            {subtitle}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </Animated.View>
            ) : null}

            {todayTasks.length > 0 ? (
              <Animated.View entering={revealSide(140, "left")} className="mt-2">
                <View className="flex-row items-center justify-between mb-2">
                  <Text weight="semibold" className="text-h2 text-text-primary">
                    Tasks due
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {todayTasks.length}
                  </Text>
                </View>
                <View className="gap-1">
                  {todayTasks.map((task) => {
                    const taskTime = formatTaskTime(task);
                    const priorityColor = getColor(
                      `p${Math.min(3, Math.max(0, task.priority ?? 3))}`,
                      isDark,
                    );
                    return (
                      <Pressable
                        key={task.id}
                        onPress={() =>
                          task.id
                            ? router.push(`/task/${task.id}` as any)
                            : undefined
                        }
                        className="flex-row items-center gap-3 py-3 active:opacity-70"
                      >
                        <View
                          className="w-6 h-6 rounded-pill border-2"
                          style={{ borderColor: secondary }}
                        />
                        <Text
                          weight="medium"
                          className="text-body text-text-primary flex-1"
                        >
                          {task.title}
                        </Text>
                        <View
                          className="w-3 h-3 rounded-xs"
                          style={{ backgroundColor: priorityColor }}
                        />
                        {taskTime ? (
                          <Text
                            weight="medium"
                            className="text-caption text-text-secondary w-11 text-right"
                          >
                            {taskTime}
                          </Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </Animated.View>
            ) : null}

            {!hasDayContent ? (
              <Animated.View
                entering={revealZoom(110)}
                className="items-center justify-center py-10"
              >
                <View
                  className="w-20 h-20 rounded-pill items-center justify-center"
                  style={{ backgroundColor: withOpacity(accent, 0.12) }}
                >
                  <Sun size={40} color={accent} />
                </View>
                <Text
                  weight="semibold"
                  className="text-h2 text-text-primary mt-5"
                >
                  Your day is open
                </Text>
                <Text className="text-body text-text-secondary text-center mt-2">
                  Add the first thing you want to get done today.
                </Text>
                <Pressable
                  onPress={() => router.push("/(modals)/add-task")}
                  className="mt-5 h-12 px-6 rounded-card bg-accent items-center justify-center active:opacity-80"
                >
                  <Text weight="semibold" className="text-body text-on-accent">
                    Add something
                  </Text>
                </Pressable>
              </Animated.View>
            ) : null}

            {allHabits.length > 0 ? (
              <Animated.View entering={revealUp(170)} className="mt-6">
                <View className="flex-row items-center justify-between mb-4">
                  <Text weight="semibold" className="text-h2 text-text-primary">
                    Habits
                  </Text>
                  <Text className="text-body text-text-secondary">
                    {doneHabits} of {allHabits.length} done
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 18, paddingRight: 8 }}
                >
                  {allHabits.map((habit) => (
                    <TodayHabitButton
                      key={habit.id}
                      habit={habit}
                      todayKey={todayHabitKey}
                      isDark={isDark}
                      onChanged={() => reexecuteHabits()}
                    />
                  ))}
                </ScrollView>
              </Animated.View>
            ) : null}
          </ScrollView>
        )}

        {!isLoading ? (
          <View
            pointerEvents="box-none"
            className="absolute bottom-0 left-0 right-0 flex-row items-end gap-3 px-4 pb-3 pt-1"
          >
            {nextEvent ? (
              <Pressable
                onPress={() =>
                  router.push(`/event/${nextEvent.event.id}` as any)
                }
                className="flex-1 flex-row items-center gap-3 bg-surface rounded-card px-4 py-3 active:opacity-70"
                style={{
                  borderWidth: 1,
                  borderColor: withOpacity(accent, 0.55),
                }}
              >
                <View
                  className="w-1 h-6 rounded-pill"
                  style={{ backgroundColor: eventColor }}
                />
                <View className="flex-1">
                  <Text className="text-caption text-text-secondary">
                    Next up {formatInMinutes(nextEvent.start - nowMinutes)}
                  </Text>
                  <Text
                    weight="semibold"
                    className="text-body text-text-primary"
                    numberOfLines={1}
                  >
                    {nextEvent.event.title}
                  </Text>
                </View>
                <ChevronRight size={20} color={secondary} />
              </Pressable>
            ) : (
              <View className="flex-1" />
            )}

            <Pressable
              onPress={() => router.push("/(modals)/quick-capture")}
              className="w-15 h-15 rounded-pill bg-accent items-center justify-center active:opacity-80"
              style={{
                shadowColor: "#6366F1",
                shadowOpacity: 0.3,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
                elevation: 6,
              }}
            >
              <Plus size={28} color="#FFFFFF" strokeWidth={2.5} />
            </Pressable>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
