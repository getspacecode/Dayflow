import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealSide } from "@/utils/animations";
import { router } from "expo-router";
import { useQuery } from "urql";
import { Check, Target } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import { projectIcons } from "@/data/icons";
import { Habit, HabitsQuery } from "@/api/habit";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  calculateStreaks,
  frequencyLabel,
  lastNDays,
  toDateKey,
} from "@/utils/habits";

function HabitDots({ checked }: { checked: Set<string> }) {
  const { isDark } = useTheme();
  const habitColor = getColor("habit", isDark);
  const border = getColor("border", isDark);
  const days = useMemo(() => lastNDays(14), []);
  const values = days.map((d) => checked.has(toDateKey(d)));

  return (
    <View className="flex-row items-center mt-4">
      {values.map((isChecked, index) => {
        const isToday = index === values.length - 1;
        return (
          <View key={index} className="flex-row items-center">
            <View
              className="w-3 h-3 rounded-pill"
              style={{
                backgroundColor: isChecked ? habitColor : undefined,
                borderWidth: isChecked ? 0 : 2,
                borderColor: isToday ? habitColor : border,
              }}
            />
            {index < values.length - 1 ? (
              <View
                className="w-2.5 h-1"
                style={{
                  backgroundColor:
                    isChecked && values[index + 1] ? habitColor : "transparent",
                }}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function HabitCard({ habit }: { habit: Habit }) {
  const { isDark } = useTheme();
  const habitColor = getColor("habit", isDark);
  const ringColor = withOpacity(habitColor, 0.35);
  const checked = useMemo(
    () => new Set(habit.checkins.map((c) => c.date)),
    [habit.checkins],
  );
  const { current } = useMemo(
    () => calculateStreaks(habit.checkins),
    [habit.checkins],
  );
  const today = toDateKey(new Date());
  const doneToday = checked.has(today);
  const Icon =
    projectIcons.find((i) => i.id === habit.icon)?.icon ?? Target;

  return (
    <Pressable
      onPress={() => router.push(`/(tabs)/profile/habits/${habit.id}` as any)}
      className="bg-surface border border-border rounded-card p-4 active:opacity-70"
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-row items-center gap-3 flex-1">
          <View
            key={doneToday ? "done" : "pending"}
            className="w-12 h-12 rounded-pill items-center justify-center overflow-hidden"
            style={{
              borderWidth: doneToday ? 0 : 2,
              borderColor: ringColor,
              backgroundColor: doneToday ? habitColor : "transparent",
            }}
          >
            {doneToday ? (
              <Check size={24} color="#FFFFFF" strokeWidth={3} />
            ) : (
              <Icon size={24} color={getColor("textPrimary", isDark)} />
            )}
          </View>
          <View className="flex-1">
            <Text weight="semibold" className="text-h2 text-text-primary">
              {habit.title}
            </Text>
            <Text className="text-caption text-text-secondary mt-1">
              {frequencyLabel(habit.frequency)}
            </Text>
          </View>
        </View>

        <View className="items-end">
          <Text weight="bold" className="text-h2 text-text-primary">
            {current} {current === 1 ? "day" : "days"}
          </Text>
          <Text className="text-caption text-text-secondary">streak</Text>
        </View>
      </View>

      <HabitDots checked={checked} />
    </Pressable>
  );
}

export default function Habits() {
  const [{ data, error, fetching }, reexecute] = useQuery<{
    habits: Habit[];
  }>({
    query: HabitsQuery,
    requestPolicy: "network-only",
  });
  const { isDark } = useTheme();
  useFocusRefresh(reexecute);

  const habits = data?.habits ?? [];
  const isLoading = fetching && !data;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          title="Habits"
          add={{
            enabled: true,
            fn: () => router.push("/(modals)/add-habit"),
          }}
        />

        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={getColor("accent", isDark)} />
          </View>
        ) : error && !data ? (
          <ErrorState
            message="We couldn't load your habits."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : (
          <ScrollView
            className="flex-1 mt-5"
            contentContainerStyle={{ paddingBottom: 96 }}
            showsVerticalScrollIndicator={false}
          >
            {habits.length === 0 ? (
              <View className="items-center justify-center py-24">
                <Text weight="semibold" className="text-h2 text-text-secondary">
                  No habits yet
                </Text>
                <Text className="text-body text-text-secondary mt-1">
                  Tap + to build your first habit
                </Text>
              </View>
            ) : (
              <>
                <View className="gap-3">
                  {habits.map((habit, index) => (
                    <Animated.View
                      key={habit.id}
                      entering={revealSide(index * 50, "left")}
                    >
                      <HabitCard habit={habit} />
                    </Animated.View>
                  ))}
                </View>
                <Text className="text-caption text-text-secondary text-center mt-6">
                  The last 14 days. Joined dots are a streak.
                </Text>
              </>
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
