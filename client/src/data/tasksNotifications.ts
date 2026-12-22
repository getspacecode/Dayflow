import { Task } from "@/api/task";
import * as Notifications from "expo-notifications";

async function canNotify() {
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted";
}

export async function cancelTaskNotification(
  notificationId?: string | null,
): Promise<void> {
  if (!notificationId) return;

  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error("Failed to cancel task notification:", error);
  }
}

export async function scheduleTaskNotification(
  task: Task,
): Promise<string | null> {
  if (!task.id || task.completed) return null;

  const dueAt = new Date(task.dueAt);
  if (Number.isNaN(dueAt.getTime()) || dueAt.getTime() <= Date.now()) {
    return null;
  }

  if (!(await canNotify())) return null;

  await cancelTaskNotification(task.notificationId);

  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: "Task reminder",
        body: task.title,
        data: {
          taskId: String(task.id),
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: dueAt,
      },
    });
  } catch (error) {
    console.error("Failed to schedule task notification:", error);
    return null;
  }
}

export async function snoozeTaskNotification(
  task: Task,
  minutes = 10,
): Promise<string | null> {
  if (!task.id) return null;
  if (!(await canNotify())) return null;

  await cancelTaskNotification(task.notificationId);

  try {
    return await Notifications.scheduleNotificationAsync({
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
  } catch (error) {
    console.error("Failed to schedule task notification:", error);
    return null;
  }
}
