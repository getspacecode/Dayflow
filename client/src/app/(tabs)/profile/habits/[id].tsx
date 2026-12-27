import { useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "urql";
import {
  Check,
  ChevronRight,
  History,
  Repeat,
  Target,
  Trash2,
} from "lucide-react-native";

import { closePopups, ErrorState, Group, Header, Text, toast } from "@/components";
import {
  DeleteHabitDocument,
  Habit,
  HabitQuery,
  ToggleHabitCheckinDocument,
} from "@/api/habit";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  calculateStreaks,
  frequencyLabel,
  lastCheckinLabel,
  targetDaysLabel,
  toDateKey,
} from "@/utils/habits";

function MonthCalendar({ checked }: { checked: Set<string> }) {
  const { isDark } = useTheme();
  const habitColor = getColor("habit", isDark);
  const border = getColor("border", isDark);
  const now = new Date();
  const viewDate = new Date(now.getFullYear(), now.getMonth(), 1);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((firstOffset + daysInMonth) / 7) * 7;

  const cells: (number | null)[] = Array.from({ length: totalCells }, (_, i) => {
    const day = i - firstOffset + 1;
    return day >= 1 && day <= daysInMonth ? day : null;
  });

  const rows: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  const todayKey = toDateKey(now);
  const monthLabel = viewDate.toLocaleDateString(undefined, {
    month: "long",
  });

  return (
    <View className="bg-surface border border-border rounded-card p-4">
      <Text weight="semibold" className="text-h2 text-text-primary mb-3">
        {monthLabel}
      </Text>

      <View className="flex-row mb-1">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <View key={`${d}-${i}`} style={{ width: `${100 / 7}%` }} className="items-center">
            <Text className="text-micro text-text-secondary">{d}</Text>
          </View>
        ))}
      </View>

      {rows.map((row, rowIndex) => (
        <View key={rowIndex} className="flex-row">
          {row.map((day, colIndex) => {
            if (day === null) {
              return (
                <View
                  key={`empty-${colIndex}`}
                  style={{ width: `${100 / 7}%` }}
                  className="h-11"
                />
              );
            }
            const date = new Date(year, month, day);
            const key = toDateKey(date);
            const isChecked = checked.has(key);
            const isToday = key === todayKey;
            const isFuture = key > todayKey;
            const prevDay = colIndex > 0 ? row[colIndex - 1] : null;
            const nextDay = colIndex < 6 ? row[colIndex + 1] : null;
            const prevChecked =
              prevDay != null &&
              checked.has(toDateKey(new Date(year, month, prevDay)));
            const nextChecked =
              nextDay != null &&
              checked.has(toDateKey(new Date(year, month, nextDay)));

            return (
              <View
                key={key}
                style={{ width: `${100 / 7}%` }}
                className="h-11 items-center justify-center relative"
              >
                {isChecked && prevChecked ? (
                  <View
                    className="absolute h-1"
                    style={{
                      backgroundColor: habitColor,
                      left: 0,
                      width: "50%",
                      top: 20,
                    }}
                  />
                ) : null}
                {isChecked && nextChecked ? (
                  <View
                    className="absolute h-1"
                    style={{
                      backgroundColor: habitColor,
                      right: 0,
                      width: "50%",
                      top: 20,
                    }}
                  />
                ) : null}
                <View
                  key={isChecked ? "checked" : "unchecked"}
                  className="w-8 h-8 rounded-pill items-center justify-center overflow-hidden z-10"
                  style={{
                    backgroundColor: isChecked ? habitColor : "transparent",
                    borderWidth:
                      !isChecked && (isToday || !isFuture) ? 1.5 : 0,
                    borderColor:
                      isToday && !isChecked
                        ? habitColor
                        : !isFuture
                          ? border
                          : undefined,
                  }}
                >
                  <Text
                    weight={isToday && !isChecked ? "semibold" : "regular"}
                    className={`text-caption ${
                      isChecked
                        ? "text-white"
                        : isToday && !isChecked
                          ? "text-text-primary"
                          : "text-text-secondary"
                    }`}
                  >
                    {day}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function HabitDetailRow({
  icon: Icon,
  label,
  value,
  onPress,
}: {
  icon: typeof Repeat;
  label: string;
  value: string;
  onPress?: () => void;
}) {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);

  const content = (
    <>
      <View className="flex-row items-center gap-3 flex-1">
        <Icon size={20} color={secondary} />
        <Text className="text-body text-text-primary">{label}</Text>
      </View>
      <View className="flex-row items-center gap-2 max-w-[55%]">
        <Text
          className="text-body text-text-secondary text-right"
          numberOfLines={1}
        >
          {value}
        </Text>
        {onPress ? <ChevronRight size={20} color={secondary} /> : null}
      </View>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        className="flex-row items-center justify-between active:opacity-60"
      >
        {content}
      </Pressable>
    );
  }
  return <View className="flex-row items-center justify-between">{content}</View>;
}

export default function HabitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const danger = getColor("danger", isDark);
  const habitColor = getColor("habit", isDark);

  const [{ data, error, fetching }, reexecute] = useQuery<{
    habit: Habit | null;
  }>({
    query: HabitQuery,
    variables: { id },
    requestPolicy: "network-only",
  });
  const [{ fetching: checking }, toggleCheckin] = useMutation<
    { toggleHabitCheckin: Habit },
    { id: string; date: string }
  >(ToggleHabitCheckinDocument);
  const [{ fetching: deleting }, deleteHabit] = useMutation<
    { deleteHabit: boolean },
    { id: string }
  >(DeleteHabitDocument);

  useFocusRefresh(reexecute);

  const habit = data?.habit;
  const checked = useMemo(
    () => new Set((habit?.checkins ?? []).map((c) => c.date)),
    [habit],
  );
  const { current, best } = useMemo(
    () => calculateStreaks(habit?.checkins ?? []),
    [habit],
  );
  const todayKey = toDateKey(new Date());
  const doneToday = checked.has(todayKey);
  const busy = checking || deleting;

  const openEdit = () => {
    if (!habit) return;
    router.push({
      pathname: "/(modals)/add-habit",
      params: { id: habit.id },
    } as any);
  };

  const confirmDelete = () => {
    if (!habit) return;
    Alert.alert("Delete habit", "This habit and its history will be deleted.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const result = await deleteHabit({ id: habit.id });
          if (result.error) {
            toast("Could not delete habit");
            return;
          }
          closePopups();
          toast("Habit deleted");
          router.dismissTo("/(tabs)/profile/habits" as any);
        },
      },
    ]);
  };

  const handleCheckin = async () => {
    if (!habit || busy) return;
    const result = await toggleCheckin({ id: habit.id, date: todayKey });
    if (result.error) {
      toast("Could not update check-in");
      return;
    }
    toast(doneToday ? "Check-in removed" : "Checked in for today");
    reexecute({ requestPolicy: "network-only" });
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          edit={{ enabled: Boolean(habit), fn: openEdit }}
          more={{
            enabled: Boolean(habit),
            children: (
              <Group>
                <Pressable
                  onPress={confirmDelete}
                  disabled={deleting}
                  className="flex-row gap-3 active:opacity-60"
                >
                  <Trash2 size={20} color={danger} />
                  <Text className="text-danger">
                    {deleting ? "Deleting..." : "Delete"}
                  </Text>
                </Pressable>
              </Group>
            ),
          }}
        />

        {fetching && !habit ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={accent} />
          </View>
        ) : error && !habit ? (
          <ErrorState
            message="We couldn't load this habit."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : !habit ? (
          <View className="flex-1 items-center justify-center">
            <Text weight="semibold" className="text-h2 text-text-primary">
              Habit not found
            </Text>
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 16 }}
            showsVerticalScrollIndicator={false}
            className="mt-5"
          >
            <Animated.View entering={FadeInDown.duration(300)}>
              <View className="flex-row items-center gap-3">
                <View
                  key={doneToday ? "done" : "pending"}
                  className="w-7 h-7 rounded-pill items-center justify-center overflow-hidden"
                  style={{
                    backgroundColor: doneToday ? habitColor : "transparent",
                    borderWidth: doneToday ? 0 : 4,
                    borderColor: habitColor,
                  }}
                >
                  {doneToday ? (
                    <Check size={18} color="#FFFFFF" strokeWidth={3} />
                  ) : null}
                </View>
                <Text
                  weight="bold"
                  className="text-h1 text-text-primary flex-1"
                >
                  {habit.title}
                </Text>
              </View>
            </Animated.View>

            <Animated.View
              entering={FadeInDown.delay(50).duration(300)}
              className="mt-6 flex-row items-end justify-between"
            >
              <View className="flex-row items-end gap-2">
                <Text
                  weight="bold"
                  className="text-display text-text-primary leading-none"
                >
                  {current}
                </Text>
                <Text
                  weight="medium"
                  className="text-h2 text-text-secondary mb-1"
                >
                  {current === 1 ? "day" : "days"} in a row
                </Text>
              </View>
              <Text
                weight="semibold"
                className="text-body text-text-primary mb-1"
              >
                Best: {best} {best === 1 ? "day" : "days"}
              </Text>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(100).duration(300)}>
              <View className="mt-5">
                <MonthCalendar checked={checked} />
              </View>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(150).duration(300)}>
              <View className="mt-5">
                <Group>
                  <HabitDetailRow
                    icon={Repeat}
                    label="Frequency"
                    value={frequencyLabel(habit.frequency)}
                    onPress={openEdit}
                  />
                  <HabitDetailRow
                    icon={Target}
                    label="Target days"
                    value={targetDaysLabel(habit.targetDays)}
                    onPress={openEdit}
                  />
                  <HabitDetailRow
                    icon={History}
                    label="Last check-in"
                    value={lastCheckinLabel(habit.checkins)}
                  />
                </Group>
              </View>
            </Animated.View>

          </ScrollView>
        )}

        {habit ? (
          <Pressable
            onPress={handleCheckin}
            disabled={busy}
            className="mt-4 h-14 rounded-card bg-accent flex-row items-center justify-center gap-2 active:opacity-80"
            style={{ opacity: busy ? 0.5 : 1 }}
          >
            <Check size={22} color="#FFFFFF" />
            <Text weight="semibold" className="text-body text-on-accent">
              {checking
                ? "Updating..."
                : doneToday
                  ? "Undo today's check-in"
                  : "Check in for today"}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
