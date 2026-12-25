import { useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealUp } from "@/utils/animations";
import { router } from "expo-router";
import { useMutation, useQuery } from "urql";
import { AlarmClock, Check, Trash2 } from "lucide-react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import { toast } from "@/components/ui/Toast";
import {
  CompleteReminderDocument,
  DeleteReminderDocument,
  Reminder,
  ReminderMutationData,
  RemindersQuery,
  SnoozeReminderDocument,
} from "@/api/reminder";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  groupReminders,
  reminderCompletedSubtitle,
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
  const danger = getColor("danger", isDark);
  const isCompleted = reminder.completed;
  const [completeState, completeReminder] = useMutation<
    ReminderMutationData,
    { id: string }
  >(CompleteReminderDocument);
  const [snoozeState, snoozeReminder] = useMutation<
    ReminderMutationData,
    { id: string; until: string }
  >(SnoozeReminderDocument);
  const [deleteState, deleteReminder] = useMutation<
    { deleteReminder: boolean },
    { id: string }
  >(DeleteReminderDocument);

  const busy =
    completeState.fetching || snoozeState.fetching || deleteState.fetching;

  const handleDelete = () => {
    if (busy) return;
    Alert.alert("Delete reminder", "This reminder will be permanently deleted.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const result = await deleteReminder({ id: reminder.id });
          if (result.error) {
            toast("Could not delete reminder");
            return;
          }
          toast("Reminder deleted");
          reexecute();
        },
      },
    ]);
  };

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
        <View
          className="flex-row ml-4 overflow-hidden"
          style={{
            opacity: busy ? 0.5 : 1,
            borderTopRightRadius: 12,
            borderBottomRightRadius: 12,
          }}
        >
          {!isCompleted ? (
            <>
              <Pressable
                onPress={handleDelete}
                disabled={busy}
                className="w-20 justify-center items-center active:opacity-80"
                style={{ backgroundColor: danger }}
              >
                <Trash2 size={20} color="#111827" />
                <Text
                  weight="semibold"
                  className="text-on-bright text-caption mt-1"
                >
                  Delete
                </Text>
              </Pressable>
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
            </>
          ) : null}
          <Pressable
            onPress={isCompleted ? handleDelete : handleDone}
            disabled={busy}
            className="w-20 justify-center items-center active:opacity-80"
            style={{
              backgroundColor: isCompleted ? danger : success,
              borderTopRightRadius: 12,
              borderBottomRightRadius: 12,
            }}
          >
            {isCompleted ? (
              <Trash2 size={20} color="#111827" />
            ) : (
              <Check size={20} color="#111827" />
            )}
            <Text
              weight="semibold"
              className="text-on-bright text-caption mt-1"
            >
              {isCompleted ? "Delete" : "Done"}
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
          <Text
            weight="semibold"
            className={`text-body ${
              isCompleted ? "text-text-secondary" : "text-text-primary"
            }`}
          >
            {reminderLeftLabel(reminder)}
          </Text>
        </View>
        {isCompleted ? (
          <View className="w-3.5 h-3.5 mr-4 items-center justify-center">
            <Check size={14} color={success} />
          </View>
        ) : (
          <View
            className="w-3.5 h-3.5 rounded-xs mr-4"
            style={{
              backgroundColor: warning,
              transform: [{ rotate: "45deg" }],
            }}
          />
        )}
        <View className="flex-1">
          <Text
            weight="medium"
            className={`text-body ${
              isCompleted
                ? "text-text-secondary line-through"
                : "text-text-primary"
            }`}
          >
            {reminder.title}
          </Text>
          <Text className="text-caption text-text-secondary mt-1">
            {isCompleted
              ? reminderCompletedSubtitle(reminder)
              : reminderSubtitle(reminder)}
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
        ) : error && !data ? (
          <ErrorState
            message="We couldn't load your reminders."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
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
                  entering={revealUp(groupIndex * 50)}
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
