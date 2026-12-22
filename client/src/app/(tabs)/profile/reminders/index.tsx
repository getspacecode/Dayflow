import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router } from "expo-router";
import { useMutation, useQuery } from "urql";
import { AlarmClock, Check } from "lucide-react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import { toast } from "@/components/ui/Toast";
import {
  CompleteReminderDocument,
  Reminder,
  ReminderMutationData,
  RemindersQuery,
  SnoozeReminderDocument,
} from "@/api/reminder";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  groupReminders,
  reminderLeftLabel,
  reminderSubtitle,
} from "@/utils/reminders";

function ReminderRow({
  reminder,
  reexecute,
}: {
  reminder: Reminder;
  reexecute: () => void;
}) {
  const { isDark } = useTheme();
  const warning = getColor("warning", isDark);
  const success = getColor("success", isDark);
  const [completeState, completeReminder] = useMutation<
    ReminderMutationData,
    { id: string }
  >(CompleteReminderDocument);
  const [snoozeState, snoozeReminder] = useMutation<
    ReminderMutationData,
    { id: string; until: string }
  >(SnoozeReminderDocument);

  const busy = completeState.fetching || snoozeState.fetching;

  const handleDone = async () => {
    if (busy) return;
    const result = await completeReminder({ id: reminder.id });
    if (result.error) {
      toast("Could not complete reminder");
      return;
    }
    toast(
      result.data?.completeReminder?.completed
        ? "Reminder completed"
        : "Reminder completed — next one scheduled",
    );
    reexecute();
  };

  const handleSnooze = async () => {
    if (busy) return;
    const until = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const result = await snoozeReminder({ id: reminder.id, until });
    if (result.error) {
      toast("Could not snooze reminder");
      return;
    }
    toast("Reminder snoozed for 1 hour");
    reexecute();
  };

  return (
    <Swipeable
      friction={2}
      rightThreshold={60}
      overshootRight={false}
      renderRightActions={() => (
        <View className="flex-row ml-4" style={{ opacity: busy ? 0.5 : 1 }}>
          <Pressable
            onPress={handleSnooze}
            disabled={busy}
            className="w-20 justify-center items-center active:opacity-80"
            style={{ backgroundColor: warning }}
          >
            <AlarmClock size={20} color="#111827" />
            <Text
              weight="semibold"
              className="text-on-bright text-caption mt-1"
            >
              Snooze
            </Text>
          </Pressable>
          <Pressable
            onPress={handleDone}
            disabled={busy}
            className="w-20 justify-center items-center active:opacity-80"
            style={{ backgroundColor: success }}
          >
            <Check size={20} color="#111827" />
            <Text
              weight="semibold"
              className="text-on-bright text-caption mt-1"
            >
              Done
            </Text>
          </Pressable>
        </View>
      )}
    >
      <Pressable
        onPress={() =>
          router.push(`/(tabs)/profile/reminders/${reminder.id}` as any)
        }
        disabled={busy}
        className="bg-surface border border-border rounded-card px-4 py-4 flex-row items-center active:opacity-70"
        style={{ opacity: busy ? 0.5 : 1 }}
      >
        <View className="w-14">
          <Text weight="semibold" className="text-body text-text-primary">
            {reminderLeftLabel(reminder)}
          </Text>
        </View>
        <View
          className="w-3.5 h-3.5 rounded-xs mr-4"
          style={{
            backgroundColor: warning,
            transform: [{ rotate: "45deg" }],
          }}
        />
        <View className="flex-1">
          <Text weight="medium" className="text-body text-text-primary">
            {reminder.title}
          </Text>
          <Text className="text-caption text-text-secondary mt-1">
            {reminderSubtitle(reminder)}
          </Text>
        </View>
      </Pressable>
    </Swipeable>
  );
}

export default function Reminders() {
  const [{ data, error, fetching }, reexecute] = useQuery<{
    reminders: Reminder[];
  }>({
    query: RemindersQuery,
    requestPolicy: "network-only",
  });
  const { isDark } = useTheme();

  useFocusRefresh(reexecute);
  if (error) console.error(error);

  const groups = useMemo(
    () => groupReminders(data?.reminders ?? []),
    [data?.reminders],
  );
  const isLoading = fetching && !data;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          title="Reminders"
          add={{
            enabled: true,
            fn: () => router.push("/(modals)/add-reminder"),
          }}
        />

        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={getColor("accent", isDark)} />
          </View>
        ) : (
          <ScrollView
            className="flex-1 mt-5"
            contentContainerStyle={{ paddingBottom: 96 }}
            showsVerticalScrollIndicator={false}
          >
            {groups.length === 0 ? (
              <View className="flex-1 items-center justify-center py-24">
                <Text weight="semibold" className="text-h2 text-text-secondary">
                  No reminders yet
                </Text>
                <Text className="text-body text-text-secondary mt-1">
                  Tap + to create your first reminder
                </Text>
              </View>
            ) : (
              groups.map((group, groupIndex) => (
                <Animated.View
                  key={group.key}
                  entering={FadeInDown.delay(groupIndex * 50).duration(350)}
                  className="mb-6"
                >
                  <Text
                    weight="semibold"
                    className="text-h2 text-text-primary mb-3"
                  >
                    {group.label}
                  </Text>
                  <View className="gap-3">
                    {group.items.map((reminder) => (
                      <ReminderRow
                        key={reminder.id}
                        reminder={reminder}
                        reexecute={reexecute}
                      />
                    ))}
                  </View>
                </Animated.View>
              ))
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
