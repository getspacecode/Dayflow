import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  PanResponder,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "urql";

import AddButton from "@/components/layout/AddButton";
import CalendarDaySheet from "@/components/calendar/CalendarDaySheet";
import CalendarItemList from "@/components/calendar/CalendarItemList";
import CalendarMonthGrid from "@/components/calendar/CalendarMonthGrid";
import CalendarWeekGrid, {
  CALENDAR_TIME_COL_WIDTH,
} from "@/components/calendar/CalendarWeekGrid";
import CalendarWeekStrip from "@/components/calendar/CalendarWeekStrip";
import Text from "@/components/ui/Text";
import { EventsQuery, type Event } from "@/api/event";
import { RemindersQuery, type Reminder } from "@/api/reminder";
import { TasksQuery, type Task } from "@/api/task";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { ACCENTS, getColor } from "@/data/colors";
import {
  addCalendarDays,
  buildCalendarItemsByDate,
  CalendarFilter,
  CalendarItem,
  CalendarItemType,
  CalendarView,
  CALENDAR_WEEKDAYS,
  filterCalendarItemsByType,
  formatCalendarAgendaDate,
  formatCalendarDaySummary,
  formatCalendarMonth,
  getCalendarMonthDates,
  getCalendarWeekDates,
  toCalendarDateKey,
} from "@/utils/calendar";

const FILTER_OPTIONS: { id: CalendarFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "event", label: "Events" },
  { id: "task", label: "Tasks" },
  { id: "reminder", label: "Reminders" },
];

function FilterGlyph({
  type,
  color,
}: {
  type: CalendarItemType;
  color: string;
}) {
  if (type === "event") {
    return (
      <View
        style={{ width: 4, height: 12, borderRadius: 2, backgroundColor: color }}
      />
    );
  }
  if (type === "task") {
    return (
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          borderWidth: 2.5,
          borderColor: color,
        }}
      />
    );
  }
  return (
    <View
      style={{
        width: 9,
        height: 9,
        borderRadius: 2,
        backgroundColor: color,
        transform: [{ rotate: "45deg" }],
      }}
    />
  );
}

export default function Calendar() {
  const { isDark, accent } = useTheme();
  const accentColor = ACCENTS[accent][isDark ? "dark" : "light"];
  const primary = getColor("textPrimary", isDark);
  const secondary = getColor("textSecondary", isDark);
  const surface = getColor("surface", isDark);
  const border = getColor("border", isDark);
  const eventColor = getColor("event", isDark);
  const taskColor = getColor("task", isDark);
  const reminderColor = getColor("reminder", isDark);

  const [view, setView] = useState<CalendarView>("week");
  const [filter, setFilter] = useState<CalendarFilter>("all");
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  });
  const [daySheetOpen, setDaySheetOpen] = useState(false);

  const [
    { data: eventsData, error: eventsError, fetching: eventsFetching },
    reexecuteEvents,
  ] = useQuery<{ events: Event[] }>({
    query: EventsQuery,
    requestPolicy: "network-only",
  });
  const [
    { data: tasksData, error: tasksError, fetching: tasksFetching },
    reexecuteTasks,
  ] = useQuery<{ tasks: Task[] }>({
    query: TasksQuery,
    requestPolicy: "network-only",
  });
  const [
    {
      data: remindersData,
      error: remindersError,
      fetching: remindersFetching,
    },
    reexecuteReminders,
  ] = useQuery<{ reminders: Reminder[] }>({
    query: RemindersQuery,
    requestPolicy: "network-only",
  });

  useFocusRefresh(reexecuteEvents);
  useFocusRefresh(reexecuteTasks);
  useFocusRefresh(reexecuteReminders);

  if (eventsError) console.error(eventsError);
  if (tasksError) console.error(tasksError);
  if (remindersError) console.error(remindersError);

  const weekDates = useMemo(
    () => getCalendarWeekDates(selectedDate),
    [selectedDate],
  );
  const monthDates = useMemo(
    () => getCalendarMonthDates(selectedDate),
    [selectedDate],
  );
  const calendarDates = view === "week" ? weekDates : monthDates;

  const itemsByDate = useMemo(
    () =>
      buildCalendarItemsByDate(
        eventsData?.events,
        tasksData?.tasks,
        remindersData?.reminders,
        calendarDates,
      ),
    [
      eventsData?.events,
      tasksData?.tasks,
      remindersData?.reminders,
      calendarDates,
    ],
  );
  const visibleItemsByDate = useMemo(
    () => filterCalendarItemsByType(itemsByDate, filter),
    [itemsByDate, filter],
  );

  const selectedKey = toCalendarDateKey(selectedDate);
  const selectedItems = visibleItemsByDate.get(selectedKey) ?? [];
  const selectedSummary = formatCalendarDaySummary(selectedItems, filter);
  const monthTitle = formatCalendarMonth(selectedDate);
  const year = selectedDate.getFullYear();

  const isLoading =
    (eventsFetching && !eventsData) ||
    (tasksFetching && !tasksData) ||
    (remindersFetching && !remindersData);
  const hasAnyData = Boolean(eventsData || tasksData || remindersData);
  const queryError = eventsError ?? tasksError ?? remindersError;
  const loadError = !hasAnyData ? queryError : null;
  const partialError = Boolean(hasAnyData && queryError);

  const retry = () => {
    reexecuteEvents({ requestPolicy: "network-only" });
    reexecuteTasks({ requestPolicy: "network-only" });
    reexecuteReminders({ requestPolicy: "network-only" });
  };

  const shiftPeriod = useCallback(
    (direction: number) => {
      if (view === "month") {
        setSelectedDate((current) => {
          const target = new Date(
            current.getFullYear(),
            current.getMonth() + direction,
            1,
          );
          const lastDay = new Date(
            target.getFullYear(),
            target.getMonth() + 1,
            0,
          ).getDate();
          return new Date(
            target.getFullYear(),
            target.getMonth(),
            Math.min(current.getDate(), lastDay),
          );
        });
        return;
      }
      setSelectedDate((current) =>
        addCalendarDays(current, direction * 7),
      );
    },
    [view],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 14 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.4,
        onPanResponderRelease: (_, gesture) => {
          if (Math.abs(gesture.dx) > 48) {
            shiftPeriod(gesture.dx < 0 ? 1 : -1);
          }
        },
        onPanResponderTerminationRequest: () => true,
      }),
    [shiftPeriod],
  );

  const selectDate = (date: Date) => {
    setSelectedDate(date);
    setDaySheetOpen(true);
  };

  const openAddEvent = () => {
    setDaySheetOpen(false);
    router.push({
      pathname: "/(modals)/add-event",
      params: { date: selectedKey },
    } as any);
  };

  const openItem = (item: CalendarItem) => {
    setDaySheetOpen(false);
    if (item.type === "event") {
      router.push(`/(tabs)/events/${item.id}` as any);
    } else if (item.type === "reminder") {
      router.push(`/(tabs)/profile/reminders/${item.id}` as any);
    } else {
      router.push("/(tabs)/tasks" as any);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <AddButton onPress={openAddEvent} />

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 96 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-3">
              <Text
                weight="bold"
                className="text-display text-text-primary"
                numberOfLines={1}
              >
                {monthTitle}
              </Text>
              <Text className="text-h2 text-text-secondary mt-0.5">
                {year}
              </Text>
            </View>

            <View
              className="flex-row items-center rounded-card border border-border p-1 mt-1"
              style={{ backgroundColor: surface }}
            >
              {(["week", "month"] as const).map((option) => {
                const active = view === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setView(option)}
                    className="h-7 px-3 rounded-chip items-center justify-center active:opacity-80"
                    style={{
                      backgroundColor: active ? accentColor : "transparent",
                    }}
                  >
                    <Text
                      weight={active ? "semibold" : "regular"}
                      className="text-body"
                      style={{ color: active ? "#FFFFFF" : secondary }}
                    >
                      {option === "week" ? "Week" : "Month"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
            className="mt-3"
            style={{ flexGrow: 0 }}
          >
            {FILTER_OPTIONS.map((option) => {
              const active = filter === option.id;
              const iconColor = active
                ? "#FFFFFF"
                : option.id === "event"
                  ? eventColor
                  : option.id === "task"
                    ? taskColor
                    : reminderColor;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setFilter(option.id)}
                  className="h-8 flex-row items-center px-3 rounded-chip border active:opacity-70"
                  style={{
                    gap: 6,
                    backgroundColor: active ? accentColor : surface,
                    borderColor: active ? accentColor : border,
                  }}
                >
                  {option.id !== "all" ? (
                    <FilterGlyph type={option.id} color={iconColor} />
                  ) : null}
                  <Text
                    weight="semibold"
                    className="text-caption"
                    style={{ color: active ? "#FFFFFF" : primary }}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {partialError ? (
            <Pressable
              onPress={retry}
              className="mt-3 py-2 rounded-card border border-border items-center justify-center active:opacity-70"
            >
              <Text className="text-caption text-text-secondary">
                Some items could not load. Tap to retry.
              </Text>
            </Pressable>
          ) : null}

          {isLoading ? (
            <View className="items-center justify-center py-28">
              <ActivityIndicator color={accentColor} />
            </View>
          ) : loadError ? (
            <View className="items-center justify-center py-24">
              <Text weight="semibold" className="text-h2 text-text-primary">
                Could not load calendar
              </Text>
              <Pressable
                onPress={retry}
                className="mt-4 px-5 h-10 rounded-chip bg-accent items-center justify-center active:opacity-80"
              >
                <Text weight="semibold" className="text-body text-on-accent">
                  Retry
                </Text>
              </Pressable>
            </View>
          ) : (
            <View {...panResponder.panHandlers}>
              <View
                className="flex-row mt-4 mb-2"
                style={{
                  paddingLeft:
                    view === "week" ? CALENDAR_TIME_COL_WIDTH : 0,
                }}
              >
                {CALENDAR_WEEKDAYS.map((label) => (
                  <Text
                    key={label}
                    className="flex-1 text-center text-caption text-text-secondary"
                  >
                    {label}
                  </Text>
                ))}
              </View>

              {view === "week" ? (
                <>
                  <View
                    style={{ paddingLeft: CALENDAR_TIME_COL_WIDTH }}
                  >
                    <CalendarWeekStrip
                      dates={weekDates}
                      selectedDate={selectedDate}
                      itemsByDate={visibleItemsByDate}
                      onSelect={selectDate}
                    />
                  </View>
                  <View className="mt-2">
                    <CalendarWeekGrid
                      dates={weekDates}
                      selectedDate={selectedDate}
                      itemsByDate={visibleItemsByDate}
                    />
                  </View>
                </>
              ) : (
                <CalendarMonthGrid
                  dates={monthDates}
                  selectedDate={selectedDate}
                  itemsByDate={visibleItemsByDate}
                  onSelect={selectDate}
                />
              )}

              <View className="mt-4">
                <View className="flex-row items-center justify-between mb-2">
                  <Text
                    weight="semibold"
                    className="text-h2 text-text-primary"
                  >
                    {formatCalendarAgendaDate(selectedDate)}
                  </Text>
                  <Pressable
                    onPress={() => setDaySheetOpen(true)}
                    hitSlop={8}
                    className="active:opacity-60"
                  >
                    <Text className="text-body text-text-secondary">
                      Open day
                    </Text>
                  </Pressable>
                </View>

                {selectedItems.length === 0 ? (
                  <Text className="text-caption text-text-secondary py-2">
                    Nothing scheduled
                  </Text>
                ) : (
                  <CalendarItemList
                    items={selectedItems}
                    onPressItem={openItem}
                  />
                )}
              </View>
            </View>
          )}
        </ScrollView>

        <CalendarDaySheet
          visible={daySheetOpen}
          date={selectedDate}
          items={selectedItems}
          summary={selectedSummary}
          onClose={() => setDaySheetOpen(false)}
          onAdd={openAddEvent}
          onPressItem={openItem}
        />
      </View>
    </SafeAreaView>
  );
}
