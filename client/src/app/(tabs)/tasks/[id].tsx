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
  Bell,
  Calendar,
  Check,
  Flag,
  Folder,
  Repeat,
  Tag,
  Trash2,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import { closePopups, ErrorState, Group, Header, Text, toast } from "@/components";
import {
  CompleteTaskDocument,
  DeleteTaskDocument,
  SetTaskNotificationData,
  SetTaskNotificationDocument,
  SetTaskNotificationVars,
  Task,
  TasksQuery,
} from "@/api/task";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  cancelTaskNotification,
  scheduleTaskNotification,
} from "@/data/tasksNotifications";
import { formatReminderValue, formatRepeatValue } from "@/utils/events";

function formatTaskDue(value: string | Date): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const dueDay = new Date(date);
  dueDay.setHours(0, 0, 0, 0);
  const diff = Math.round(
    (dueDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
  );
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
  if (diff === 0) return `Today, ${time}`;
  if (diff === 1) return `Tomorrow, ${time}`;
  if (diff === -1) return `Yesterday, ${time}`;
  return `${date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  })}, ${time}`;
}

function InfoRow({
  icon: Icon,
  label,
  value,
  dotColor,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  dotColor?: string;
}) {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);

  return (
    <View className="flex-row items-center justify-between">
      <View className="flex-row items-center gap-3 flex-1">
        <Icon size={20} color={secondary} />
        <Text className="text-body text-text-primary">{label}</Text>
      </View>
      <View className="flex-row items-center gap-2 max-w-[60%]">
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
      </View>
    </View>
  );
}

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const danger = getColor("danger", isDark);
  const secondary = getColor("textSecondary", isDark);
  const success = getColor("success", isDark);

  const [{ data, error, fetching }, reexecute] = useQuery<{
    tasks: Task[];
  }>({
    query: TasksQuery,
    requestPolicy: "network-only",
  });
  const [{ fetching: completing }, completeTask] = useMutation<
    { completeTask: boolean },
    { id: string; completed: boolean }
  >(CompleteTaskDocument);
  const [{ fetching: deleting }, deleteTask] = useMutation<
    { deleteTask: boolean },
    { id: string }
  >(DeleteTaskDocument);
  const [, setTaskNotification] = useMutation<
    SetTaskNotificationData,
    SetTaskNotificationVars
  >(SetTaskNotificationDocument);

  useFocusRefresh(reexecute);

  const task = data?.tasks.find((item) => item.id === id);
  const busy = completing || deleting;

  const handleComplete = async () => {
    if (!task?.id || busy) return;
    const completed = !task.completed;
    const result = await completeTask({ id: task.id, completed });
    if (result.error) {
      toast("Could not update task");
      return;
    }
    if (completed) {
      await cancelTaskNotification(task.notificationId);
      await setTaskNotification({ id: task.id, notificationId: null });
    } else {
      const notificationId = await scheduleTaskNotification({
        ...task,
        completed: false,
        notificationId: null,
      });
      if (notificationId) {
        await setTaskNotification({ id: task.id, notificationId });
      }
    }
    toast(completed ? "Task completed" : "Task reopened");
    reexecute({ requestPolicy: "network-only" });
  };

  const confirmDelete = () => {
    if (!task?.id) return;
    const taskId = task.id;
    Alert.alert("Delete task", "This task will be permanently deleted.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const result = await deleteTask({ id: taskId });
          if (result.error) {
            toast("Could not delete task");
            return;
          }
          await cancelTaskNotification(task.notificationId);
          closePopups();
          toast("Task deleted");
          router.back();
        },
      },
    ]);
  };

  const priority = task?.priority ?? 3;
  const priorityColor = getColor(`p${priority}`, isDark);
  const projectColor = task?.project?.color;
  const areaColor = task?.area?.color;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          edit={{
            enabled: Boolean(task),
            fn: () =>
              router.push({
                pathname: "/(modals)/add-task",
                params: { id: task?.id ?? "" },
              } as any),
          }}
          more={{
            enabled: Boolean(task),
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

        {fetching && !task ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={accent} />
          </View>
        ) : error && !task ? (
          <ErrorState
            message="We couldn't load this task."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : !task ? (
          <View className="flex-1 items-center justify-center">
            <Text weight="semibold" className="text-h2 text-text-primary">
              Task not found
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
                {task.completed ? (
                  <View
                    className="w-6 h-6 rounded-pill items-center justify-center"
                    style={{ backgroundColor: success }}
                  >
                    <Check size={15} color="#FFFFFF" />
                  </View>
                ) : (
                  <View className="w-6 h-6 rounded-pill border-2 border-text-secondary" />
                )}
                <Text
                  weight="bold"
                  className={`text-h1 flex-1 ${
                    task.completed
                      ? "text-text-secondary line-through"
                      : "text-text-primary"
                  }`}
                >
                  {task.title}
                </Text>
              </View>
            </Animated.View>

            {task.note?.trim() ? (
              <Animated.View entering={FadeInDown.delay(50).duration(300)}>
                <View className="mt-4 bg-surface border border-border rounded-card p-4">
                  <Text className="text-body text-text-primary">
                    {task.note}
                  </Text>
                </View>
              </Animated.View>
            ) : null}

            <Animated.View entering={FadeInDown.delay(80).duration(300)}>
              <View className="mt-4">
                <Group>
                  <InfoRow
                    icon={Calendar}
                    label="Date"
                    value={formatTaskDue(task.dueAt)}
                  />
                  <InfoRow
                    icon={Folder}
                    label="Project"
                    value={
                      task.project?.title ?? task.area?.name ?? "No project"
                    }
                    dotColor={projectColor ?? areaColor}
                  />
                </Group>
              </View>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(110).duration(300)}>
              <View className="mt-4 bg-surface border border-border rounded-card p-4">
                <View className="flex-row items-center gap-3">
                  <Flag size={20} color={secondary} />
                  <Text className="text-body text-text-primary">Priority</Text>
                </View>
                <View className="mt-3 flex-row bg-bg border border-border rounded-card p-1">
                  {[0, 1, 2, 3].map((value) => (
                    <View
                      key={value}
                      className="flex-1 h-9 rounded-chip items-center justify-center"
                      style={{
                        backgroundColor:
                          value === priority ? priorityColor : "transparent",
                      }}
                    >
                      <Text
                        weight="semibold"
                        className={`text-caption ${
                          value === priority
                            ? "text-on-bright"
                            : "text-text-secondary"
                        }`}
                      >
                        P{value}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </Animated.View>

            {task.tags?.length ? (
              <Animated.View entering={FadeInDown.delay(140).duration(300)}>
                <View className="mt-4 bg-surface border border-border rounded-card p-4 flex-row items-center gap-3">
                  <Tag size={20} color={secondary} />
                  <Text className="text-body text-text-primary">Tags</Text>
                  <View className="flex-1 flex-row flex-wrap justify-end gap-2">
                    {task.tags.map((tag) => (
                      <View
                        key={tag.id ?? tag.name}
                        className="px-3 py-1 rounded-chip bg-accent/10"
                      >
                        <Text className="text-caption text-accent">
                          #{tag.name}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </Animated.View>
            ) : null}

            <Animated.View entering={FadeInDown.delay(170).duration(300)}>
              <View className="mt-4">
                <Group>
                  <InfoRow
                    icon={Bell}
                    label="Reminder"
                    value={formatReminderValue(task.reminder)}
                  />
                  <InfoRow
                    icon={Repeat}
                    label="Repeat"
                    value={formatRepeatValue(task.repeat)}
                  />
                </Group>
              </View>
            </Animated.View>
          </ScrollView>
        )}

        {task ? (
          <Pressable
            onPress={handleComplete}
            disabled={busy}
            className="mt-4 h-14 rounded-card bg-accent flex-row items-center justify-center gap-2 active:opacity-80"
            style={{ opacity: busy ? 0.5 : 1 }}
          >
            <Check size={22} color="#FFFFFF" />
            <Text weight="semibold" className="text-body text-on-accent">
              {completing
                ? "Updating..."
                : task.completed
                  ? "Reopen task"
                  : "Mark as done"}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
