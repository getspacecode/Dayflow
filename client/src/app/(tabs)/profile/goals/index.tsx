import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealZoom } from "@/utils/animations";
import { router } from "expo-router";
import { useQuery } from "urql";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import GoalGauge from "@/components/goals/GoalGauge";
import { Goal, GoalsQuery } from "@/api/goal";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  formatGoalListDeadline,
  goalProgress,
  goalProgressLabel,
} from "@/utils/goals";

function GoalCard({ goal }: { goal: Goal }) {
  const { isDark } = useTheme();
  const goalColor = getColor("goal", isDark);
  const { fraction, percent } = goalProgress(goal);

  return (
    <Pressable
      onPress={() => router.push(`/(tabs)/profile/goals/${goal.id}` as any)}
      className="bg-surface border border-border rounded-card p-4 flex-row items-center gap-4 active:opacity-70"
    >
      <GoalGauge
        progress={fraction}
        width={124}
        height={80}
        strokeWidth={14}
        color={goalColor}
      >
        <Text weight="semibold" className="text-h2 text-text-primary">
          {percent}%
        </Text>
      </GoalGauge>
      <View className="flex-1">
        <Text
          weight="semibold"
          className="text-h2 text-text-primary"
          numberOfLines={2}
        >
          {goal.title}
        </Text>
        <Text className="text-body text-text-primary mt-1">
          {goalProgressLabel(goal)}
        </Text>
        <Text className="text-caption text-text-secondary mt-1">
          {formatGoalListDeadline(goal.deadline)}
        </Text>
      </View>
    </Pressable>
  );
}

export default function Goals() {
  const [{ data, error, fetching }, reexecute] = useQuery<{ goals: Goal[] }>({
    query: GoalsQuery,
    requestPolicy: "network-only",
  });
  const { isDark } = useTheme();
  useFocusRefresh(reexecute);

  const goals = data?.goals ?? [];
  const isLoading = fetching && !data;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          title="Goals"
          add={{
            enabled: true,
            fn: () => router.push("/(modals)/add-goal" as any),
          }}
        />

        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={getColor("accent", isDark)} />
          </View>
        ) : error && !data ? (
          <ErrorState
            message="We couldn't load your goals."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : (
          <ScrollView
            className="flex-1 mt-5"
            contentContainerStyle={{ paddingBottom: 96 }}
            showsVerticalScrollIndicator={false}
          >
            {goals.length === 0 ? (
              <View className="items-center justify-center py-24">
                <Text weight="semibold" className="text-h2 text-text-secondary">
                  No goals yet
                </Text>
                <Text className="text-body text-text-secondary mt-1">
                  Tap + to set your first goal
                </Text>
              </View>
            ) : (
              <View className="gap-3">
                {goals.map((goal, index) => (
                  <Animated.View
                    key={goal.id}
                    entering={revealZoom(index * 50)}
                  >
                    <GoalCard goal={goal} />
                  </Animated.View>
                ))}
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
