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
  Folder,
  Repeat,
  Trash2,
} from "lucide-react-native";

import { closePopups, ErrorState, Group, Header, Text, toast } from "@/components";
import VcsItemMenuItem from "@/components/vcs/VcsItemMenuItem";
import {
  CompleteReminderDocument,
  DeleteReminderDocument,
  Reminder,
  ReminderMutationData,
  ReminderQuery,
  SnoozeReminderDocument,
} from "@/api/reminder";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  formatReminderRepeat,
  padTime,
  reminderCompletedSubtitle,
  reminderDetailDate,
} from "@/utils/reminders";

function ReminderTimeline({ reminder }: { reminder: Reminder }) {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const warning = getColor("warning", isDark);
  const date = new Date(reminder.remindAt);
  const now = new Date();
  const hour = date.getHours() + date.getMinutes() / 60;
  const marker = Number.isNaN(hour)
    ? 0
    : Math.min(100, Math.max(0, (hour / 24) * 100));
  const nowHour = now.getHours() + now.getMinutes() / 60;
  const nowMarker = Math.min(100, Math.max(0, (nowHour / 24) * 100));

  return (
    <View className="mt-5 bg-surface border border-border rounded-card p-4">
      <View className="h-12 rounded-card bg-bg border border-border relative">
        {Array.from({ length: 23 }, (_, i) => (
          <View
            key={i}
            className="absolute bottom-0 w-px h-1.5 bg-border"
            style={{ left: `${((i + 1) / 24) * 100}%` }}
          />
        ))}
        <View
          className="absolute top-0 bottom-0 w-0.5"
          style={{ left: `${nowMarker}%`, backgroundColor: accent }}
        >
          <View
            className="absolute -left-[3px] top-0 w-2 h-2 rounded-pill"
            style={{ backgroundColor: accent }}
          />
        </View>
        <View
          className="absolute w-3.5 h-3.5 rounded-xs"
          style={{
            left: `${marker}%`,
            top: "50%",
            marginLeft: -7,
            marginTop: -7,
            backgroundColor: warning,
            transform: [{ rotate: "45deg" }],
          }}
        />
      </View>
      <View className="flex-row justify-between mt-2 px-1">
        {["08", "11", "14", "17", "20"].map((label) => (
          <Text key={label} className="text-micro text-text-secondary">
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
  dotColor,
  onPress,
}: {
  icon?: typeof Folder;
  label: string;
  value: string;
  dotColor?: string;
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
        {Icon ? <Icon size={20} color={secondary} /> : null}
        <Text className="text-body text-text-primary">{label}</Text>
      </View>
      <View className="flex-row items-center gap-2 max-w-[55%]">
        {dotColor ? (
          <View
            className="w-3 h-3 rounded-xs"
            style={{ backgroundColor: dotColor }}
          />
        ) : null}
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

function snoozeIso(kind: string): string {
  const now = new Date();
  if (kind === "10 min")
    return new Date(now.getTime() + 10 * 60000).toISOString();
  if (kind === "1 hour")
    return new Date(now.getTime() + 60 * 60000).toISOString();
  if (kind === "Tonight") {
    const tonight = new Date(now);
    tonight.setHours(20, 0, 0, 0);
    if (tonight <= now) tonight.setDate(tonight.getDate() + 1);
    return tonight.toISOString();
  }
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  return tomorrow.toISOString();
}

export default function ReminderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark } = useTheme();
  const danger = getColor("danger", isDark);
  const accent = getColor("accent", isDark);
  const warning = getColor("warning", isDark);
  const success = getColor("success", isDark);

  const [{ data, error, fetching }, reexecute] = useQuery<{
    reminder: Reminder | null;
  }>({
    query: ReminderQuery,
    variables: { id },
    requestPolicy: "network-only",
  });
  const [{ fetching: deleting }, deleteReminder] = useMutation<
    { deleteReminder: boolean },
    { id: string }
  >(DeleteReminderDocument);
  const [{ fetching: completing }, completeReminder] = useMutation<
    ReminderMutationData,
    { id: string }
  >(CompleteReminderDocument);
  const [{ fetching: snoozing }, snoozeReminder] = useMutation<
    ReminderMutationData,
    { id: string; until: string }
  >(SnoozeReminderDocument);

  useFocusRefresh(reexecute);

  const reminder = data?.reminder;
  const busy = deleting || completing || snoozing;

  const openEdit = () => {
    if (!reminder) return;
    router.push({
      pathname: "/(modals)/add-reminder",
      params: { id: reminder.id },
    } as any);
  };

  const confirmDelete = () => {
    if (!reminder) return;
    Alert.alert(
      "Delete reminder",
      "This reminder will be permanently deleted.",
      [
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
            closePopups();
            toast("Reminder deleted");
            router.back();
          },
        },
      ],
    );
  };

  const handleComplete = async () => {
    if (!reminder || reminder.completed || busy) return;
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
    if (result.data?.completeReminder?.completed) router.back();
    else reexecute({ requestPolicy: "network-only" });
  };

  const handleSnooze = async (kind: string) => {
    if (!reminder || reminder.completed || busy) return;
    const result = await snoozeReminder({
      id: reminder.id,
      until: snoozeIso(kind),
    });
    if (result.error) {
      toast("Could not snooze reminder");
      return;
    }
    toast(`Snoozed ${kind.toLowerCase()}`);
    reexecute({ requestPolicy: "network-only" });
  };

  const time = reminder ? padTime(new Date(reminder.remindAt)) : "--:--";

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          edit={{ enabled: Boolean(reminder), fn: openEdit }}
          more={{
            enabled: Boolean(reminder),
            children: (
              <Group>
                {reminder ? <VcsItemMenuItem entityId={reminder.id} type="reminders" /> : null}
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

        {fetching && !reminder ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={accent} />
          </View>
        ) : error && !reminder ? (
          <ErrorState
            message="We couldn't load this reminder."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : !reminder ? (
          <View className="flex-1 items-center justify-center">
            <Text weight="semibold" className="text-h2 text-text-primary">
              Reminder not found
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
                {reminder.completed ? (
                  <Check size={18} color={success} />
                ) : (
                  <View
                    className="w-3.5 h-3.5 rounded-xs"
                    style={{
                      backgroundColor: warning,
                      transform: [{ rotate: "45deg" }],
                    }}
                  />
                )}
                <Text
                  weight="bold"
                  className={`text-h1 flex-1 ${
                    reminder.completed
                      ? "text-text-secondary line-through"
                      : "text-text-primary"
                  }`}
                >
                  {reminder.title}
                </Text>
              </View>

              <Text
                weight="bold"
                className="text-display text-text-primary mt-4"
              >
                {time}
              </Text>
              <Text className="text-body text-text-secondary mt-1">
                {reminderDetailDate(reminder)}
              </Text>
              {reminder.completed ? (
                <Text className="text-caption text-text-secondary mt-1">
                  {reminderCompletedSubtitle(reminder)}
                </Text>
              ) : null}
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(60).duration(300)}>
              <ReminderTimeline reminder={reminder} />
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(100).duration(300)}>
              <View className="mt-4">
                <Group>
                  <DetailRow
                    icon={Repeat}
                    label="Repeat"
                    value={formatReminderRepeat(reminder.repeat)}
                    onPress={openEdit}
                  />
                  <DetailRow
                    icon={Folder}
                    label="Project"
                    value={reminder.project?.title ?? "No project"}
                    dotColor={reminder.project?.color}
                    onPress={openEdit}
                  />
                </Group>
              </View>
            </Animated.View>

            {reminder.note?.trim() ? (
              <Animated.View entering={FadeInDown.delay(140).duration(300)}>
                <Text
                  weight="semibold"
                  className="text-h2 text-text-primary mt-6 mb-2"
                >
                  Notes
                </Text>
                <View className="bg-surface border border-border rounded-card p-4">
                  <Text className="text-body text-text-primary">
                    {reminder.note}
                  </Text>
                </View>
              </Animated.View>
            ) : null}

            {!reminder.completed ? (
              <Animated.View entering={FadeInDown.delay(180).duration(300)}>
                <Text
                  weight="semibold"
                  className="text-h2 text-text-primary mt-6 mb-3"
                >
                  Snooze
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {["10 min", "1 hour", "Tonight", "Tomorrow"].map((option) => (
                    <Pressable
                      key={option}
                      onPress={() => handleSnooze(option)}
                      disabled={busy}
                      className="h-10 px-4 rounded-card border border-border bg-surface items-center justify-center active:opacity-60"
                      style={{ opacity: busy ? 0.5 : 1 }}
                    >
                      <Text className="text-body text-text-primary">
                        {option}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </Animated.View>
            ) : null}
          </ScrollView>
        )}

        {reminder ? (
          reminder.completed ? (
            <Pressable
              onPress={confirmDelete}
              disabled={busy}
              className="mt-4 h-14 rounded-card bg-danger flex-row items-center justify-center gap-2 active:opacity-80"
              style={{ opacity: busy ? 0.5 : 1 }}
            >
              <Trash2 size={22} color="#FFFFFF" />
              <Text weight="semibold" className="text-body text-text-primary">
                {deleting ? "Deleting..." : "Delete reminder"}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={handleComplete}
              disabled={busy}
              className="mt-4 h-14 rounded-card bg-accent flex-row items-center justify-center gap-2 active:opacity-80"
              style={{ opacity: busy ? 0.5 : 1 }}
            >
              <Check size={22} color="#FFFFFF" />
              <Text weight="semibold" className="text-body text-on-accent">
                {completing ? "Completing..." : "Mark as done"}
              </Text>
            </Pressable>
          )
        ) : null}
      </View>
    </SafeAreaView>
  );
}
