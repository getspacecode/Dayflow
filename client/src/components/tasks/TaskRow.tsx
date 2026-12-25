import { memo, useState } from "react";
import { Pressable, useColorScheme, View } from "react-native";
import { router } from "expo-router";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { useMutation } from "urql";
import {
  AlarmClock,
  Check,
  Flag,
  RotateCcw,
  Trash2,
} from "lucide-react-native";

import {
  CompleteTaskDocument,
  DeleteTaskDocument,
  SetTaskNotificationDocument,
  SetTaskNotificationData,
  SetTaskNotificationVars,
  Task,
} from "@/api/task";
import Text from "@/components/ui/Text";
import { toast } from "@/components/ui/Toast";
import { palette } from "@/data/colors";
import {
  cancelTaskNotification,
  scheduleTaskNotification,
  snoozeTaskNotification,
} from "@/data/tasksNotifications";

function formatDue(dueAt: string | Date, kind: "Time" | "DateTime") {
  const date = new Date(dueAt);
  const now = new Date();
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;

  if (kind === "Time") return time;

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const dueDay = new Date(date);
  dueDay.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (dueDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
  );

  if (diffDays === 0) return time;
  if (diffDays === -1) return "Yesterday";
  if (diffDays === 1) return time;
  return `${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })}, ${time}`;
}

function TaskRow({
  task,
  reexecute,
  typeOfDateFormat = "DateTime",
}: {
  task: Task;
  reexecute: () => void;
  typeOfDateFormat?: "Time" | "DateTime";
}) {
  const [swiping, setSwiping] = useState(false);
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? palette.dark : palette.light;

  const [{ fetching: deleting }, deleteTask] = useMutation(DeleteTaskDocument);
  const [{ fetching: completing }, completeTask] =
    useMutation(CompleteTaskDocument);
  const [, setTaskNotification] = useMutation<
    SetTaskNotificationData,
    SetTaskNotificationVars
  >(SetTaskNotificationDocument);

  const busy = deleting || completing;
  const flagColor =
    task.priority === 0
      ? colors.p0
      : task.priority === 1
        ? colors.p1
        : task.priority === 2
          ? colors.p2
          : colors.p3;

  const handleComplete = async () => {
    const id = task.id;
    if (!id || completing) return;

    const completed = !task.completed;
    const result = await completeTask({ id, completed });
    if (result.error) {
      toast(result.error.message ?? "Could not update task");
      return;
    }

    if (completed) {
      await cancelTaskNotification(task.notificationId);
      await setTaskNotification({ id, notificationId: null });
    } else {
      const notificationId = await scheduleTaskNotification({
        ...task,
        completed: false,
        notificationId: null,
      });
      if (notificationId) {
        await setTaskNotification({ id, notificationId });
      }
    }

    reexecute();
  };

  const handleDelete = async () => {
    const id = task.id;
    if (!id || deleting) return;

    const result = await deleteTask({ id });
    if (result.error) {
      toast(result.error.message ?? "Could not delete task");
      return;
    }

    await cancelTaskNotification(task.notificationId);
    toast("Task deleted");
    reexecute();
  };

  const handleSnooze = async () => {
    const id = task.id;
    if (!id) return;

    const notificationId = await snoozeTaskNotification(task, 60);
    if (!notificationId) return;

    await setTaskNotification({ id, notificationId });
    toast("Task snoozed for 1 hour");
    reexecute();
  };

  return (
    <Swipeable
      friction={2}
      leftThreshold={60}
      rightThreshold={60}
      overshootLeft={false}
      overshootRight={false}
      enableTrackpadTwoFingerGesture
      onSwipeableOpenStartDrag={() => setSwiping(true)}
      onSwipeableClose={() => setSwiping(false)}
      onSwipeableWillClose={() => setSwiping(false)}
      renderLeftActions={() => (
        <Pressable
          onPress={handleComplete}
          disabled={busy}
          style={{
            opacity: busy ? 0.5 : 1,
            backgroundColor: task.completed ? colors.reminder : colors.success,
          }}
          className="w-20 mr-5 justify-center items-center active:opacity-80"
        >
          {task.completed ? (
            <RotateCcw size={20} color="#111827" />
          ) : (
            <Check size={20} color="#111827" />
          )}
          <Text weight="semibold" className="text-on-bright text-caption mt-1">
            {task.completed ? "Undo" : "Done"}
          </Text>
        </Pressable>
      )}
      renderRightActions={() => (
        <View className="flex-row ml-5" style={{ opacity: busy ? 0.5 : 1 }}>
          <Pressable
            onPress={handleSnooze}
            disabled={busy}
            className="bg-warning w-18 justify-center items-center active:opacity-80"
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
            onPress={handleDelete}
            disabled={busy}
            className="bg-danger w-18 justify-center items-center active:opacity-80"
          >
            <Trash2 size={20} color="#111827" />
            <Text
              weight="semibold"
              className="text-on-bright text-caption mt-1"
            >
              Delete
            </Text>
          </Pressable>
        </View>
      )}
    >
      <Pressable
        onPress={() =>
          task.id
            ? router.push(`/(tabs)/tasks/${task.id}` as any)
            : undefined
        }
        disabled={busy || !task.id}
        className="bg-bg"
        style={{ opacity: busy ? 0.5 : 1 }}
      >
        <View className="flex-row items-center gap-3 py-3">
          {task.completed ? (
            <View className="bg-success/20 rounded-pill p-1.5">
              <Check color={colors.success} size={15} />
            </View>
          ) : (
            <View className="w-6 h-6 rounded-pill border-2 border-text-secondary" />
          )}

          <View className="gap-1.5 flex-1">
            <Text
              className={`text-body text-text-primary ${
                task.completed ? "line-through" : ""
              }`}
            >
              {task.title}
            </Text>

            <View className="flex-row gap-2 items-center">
              {(task.project?.color || task.area?.color) && (
                <View
                  className="w-2 h-2 rounded-2xs"
                  style={{
                    backgroundColor: task.project?.color ?? task.area?.color,
                  }}
                />
              )}
              <Text className="text-caption text-text-secondary">
                {task.project?.title ?? task.area?.name}
              </Text>
              {task.dueAt ? (
                <Text
                  weight="medium"
                  className="text-caption text-text-secondary"
                >
                  {formatDue(task.dueAt, typeOfDateFormat)}
                </Text>
              ) : null}
            </View>
          </View>

          <View className="flex-row items-center gap-1">
            <Flag size={20} color={flagColor} />
            <Text className="text-caption text-text-secondary">
              P{task.priority}
            </Text>
          </View>
        </View>
        {!swiping && <View className="h-px bg-border ml-9" />}
      </Pressable>
    </Swipeable>
  );
}

export default memo(TaskRow);
