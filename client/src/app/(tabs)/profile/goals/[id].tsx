import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "urql";
import {
  Calendar,
  ChevronRight,
  Plus,
  Target,
  Trash2,
  TrendingUp,
} from "lucide-react-native";

import { closePopups, ErrorState, Group, Header, Text, toast } from "@/components";
import GoalGauge from "@/components/goals/GoalGauge";
import GoalProgressSheet from "@/components/goals/GoalProgressSheet";
import {
  DeleteGoalDocument,
  Goal,
  GoalQuery,
} from "@/api/goal";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  formatGoalDetailDeadline,
  formatNumber,
  formatWithUnit,
  goalPace,
  goalProgress,
  goalUnit,
} from "@/utils/goals";

function DetailRow({
  icon: Icon,
  label,
  value,
  onPress,
}: {
  icon: typeof Target;
  label: string;
  value: string;
  onPress?: () => void;
}) {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between active:opacity-60"
    >
      <View className="flex-row items-center gap-3 flex-1">
        <Icon size={20} color={secondary} />
        <Text className="text-body text-text-primary">{label}</Text>
      </View>
      <View className="flex-row items-center gap-2 max-w-[60%]">
        <Text
          className="text-body text-text-secondary text-right"
          numberOfLines={1}
        >
          {value}
        </Text>
        {onPress ? <ChevronRight size={20} color={secondary} /> : null}
      </View>
    </Pressable>
  );
}

export default function GoalDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const goalColor = getColor("goal", isDark);
  const danger = getColor("danger", isDark);
  const { width: screenWidth } = useWindowDimensions();
  const [progressOpen, setProgressOpen] = useState(false);

  const [{ data, error, fetching }, reexecute] = useQuery<{
    goal: Goal | null;
  }>({
    query: GoalQuery,
    variables: { id },
    requestPolicy: "network-only",
  });
  const [{ fetching: deleting }, deleteGoal] = useMutation<
    { deleteGoal: boolean },
    { id: string }
  >(DeleteGoalDocument);

  useFocusRefresh(reexecute);

  const goal = data?.goal;

  const openEdit = () => {
    if (!goal) return;
    router.push({
      pathname: "/(modals)/add-goal",
      params: { id: goal.id },
    } as any);
  };

  const confirmDelete = () => {
    if (!goal) return;
    Alert.alert("Delete goal", "This goal will be permanently deleted.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const result = await deleteGoal({ id: goal.id });
          if (result.error) {
            toast("Could not delete goal");
            return;
          }
          closePopups();
          toast("Goal deleted");
          router.dismissTo("/(tabs)/profile/goals" as any);
        },
      },
    ]);
  };

  const gaugeWidth = Math.min(320, screenWidth - 32);
  const gaugeStroke = Math.round(gaugeWidth * 0.085);
  const gaugeHeight = Math.round(
    gaugeWidth / 2 + gaugeStroke / 2 + gaugeStroke * 0.55,
  );
  const progress = goal ? goalProgress(goal) : null;
  const unit = goal ? goalUnit(goal) : "";
  const pace = goal ? goalPace(goal) : null;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          edit={{ enabled: Boolean(goal), fn: openEdit }}
          more={{
            enabled: Boolean(goal),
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

        {fetching && !goal ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={accent} />
          </View>
        ) : error && !goal ? (
          <ErrorState
            message="We couldn't load this goal."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : !goal || !progress || !pace ? (
          <View className="flex-1 items-center justify-center">
            <Text weight="semibold" className="text-h2 text-text-primary">
              Goal not found
            </Text>
          </View>
        ) : (
          <>
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingBottom: 16 }}
              showsVerticalScrollIndicator={false}
              className="mt-5"
            >
              <Animated.View entering={FadeInDown.duration(300)}>
                <View className="flex-row items-center gap-3">
                  <GoalGauge
                    progress={progress.fraction}
                    width={24}
                    height={16}
                    strokeWidth={4}
                    color={goalColor}
                  />
                  <Text
                    weight="bold"
                    className="text-h1 text-text-primary flex-1"
                  >
                    {goal.title}
                  </Text>
                </View>
              </Animated.View>

              <Animated.View
                entering={FadeInDown.delay(60).duration(300)}
                className="mt-6 items-center"
              >
                <GoalGauge
                  progress={progress.fraction}
                  width={gaugeWidth}
                  height={gaugeHeight}
                  strokeWidth={gaugeStroke}
                  color={goalColor}
                  bottomPadding={gaugeStroke * 0.55}
                >
                  <Text
                    weight="bold"
                    className="text-display text-text-primary"
                  >
                    {formatNumber(goal.currentValue)}
                  </Text>
                  <Text className="text-body text-text-secondary mt-1">
                    of {formatWithUnit(goal.targetValue, unit)}
                  </Text>
                </GoalGauge>
                <View
                  style={{
                    width: gaugeWidth,
                    paddingHorizontal: gaugeStroke / 2,
                    marginTop: 4,
                  }}
                  className="flex-row justify-between"
                >
                  <Text className="text-caption text-text-secondary">
                    {formatNumber(goal.startValue)}
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {formatNumber(goal.targetValue)}
                  </Text>
                </View>
              </Animated.View>

              <Animated.View entering={FadeInDown.delay(110).duration(300)}>
                <View className="bg-surface border border-border rounded-card p-4 mt-5">
                  <Text
                    weight="semibold"
                    className="text-body text-text-primary"
                  >
                    {pace.title}
                  </Text>
                  <Text className="text-caption text-text-secondary mt-1">
                    {pace.subtitle}
                  </Text>
                </View>
              </Animated.View>

              <Animated.View entering={FadeInDown.delay(160).duration(300)}>
                <View className="mt-5">
                  <Group>
                    <DetailRow
                      icon={Target}
                      label="Target"
                      value={formatWithUnit(goal.targetValue, unit)}
                      onPress={openEdit}
                    />
                    <DetailRow
                      icon={TrendingUp}
                      label="Current"
                      value={formatWithUnit(goal.currentValue, unit)}
                      onPress={() => setProgressOpen(true)}
                    />
                    <DetailRow
                      icon={Calendar}
                      label="Deadline"
                      value={formatGoalDetailDeadline(goal.deadline)}
                      onPress={openEdit}
                    />
                  </Group>
                </View>
              </Animated.View>
            </ScrollView>

            <Pressable
              onPress={() => setProgressOpen(true)}
              className="mt-4 h-14 rounded-card bg-accent flex-row items-center justify-center gap-2 active:opacity-80"
            >
              <Plus size={20} color="#FFFFFF" />
              <Text weight="semibold" className="text-body text-on-accent">
                Update progress
              </Text>
            </Pressable>
          </>
        )}
      </View>

      <GoalProgressSheet
        visible={progressOpen}
        goal={goal ?? null}
        onClose={() => setProgressOpen(false)}
        onSaved={() => {
          setProgressOpen(false);
          reexecute({ requestPolicy: "network-only" });
        }}
      />
    </SafeAreaView>
  );
}
