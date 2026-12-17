import { Task } from "@/api/task";
import * as Notifications from "expo-notifications";

export async function cancelTaskNotification(taskId: string) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  const matching = scheduled.filter(
    (notification) =>
      String(notification.content.data?.taskId) === String(taskId),
  );

  await Promise.all(
    matching.map((notification) =>
      Notifications.cancelScheduledNotificationAsync(notification.identifier),
    ),
  );
}

export async function scheduleTaskNotification(task: Task) {
  await cancelTaskNotification(task.id ?? "");

  const { status } = await Notifications.getPermissionsAsync();

  if (status !== "granted") return;

  const date = new Date(task.dueAt);

  if (date.getTime() <= Date.now()) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Task reminder",
      body: task.title,
      data: {
        taskId: String(task.id),
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
    },
  });
}

export async function snoozeTaskNotification(task: Task, minutes = 10) {
  await cancelTaskNotification(task.id ?? "");

  const { status } = await Notifications.getPermissionsAsync();

  if (status !== "granted") return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Task reminder",
      body: task.title,
      data: {
        taskId: String(task.id),
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(Date.now() + minutes * 60 * 1000),
    },
  });
}
