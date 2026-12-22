import { useEffect, useRef } from "react";
import { useMutation } from "urql";
import {
  SetTaskNotificationDocument,
  SetTaskNotificationData,
  SetTaskNotificationVars,
  Task,
} from "@/api/task";
import { scheduleTaskNotification } from "@/data/tasksNotifications";

export function useTaskNotificationSync(tasks?: Task[]) {
  const [, setTaskNotification] = useMutation<
    SetTaskNotificationData,
    SetTaskNotificationVars
  >(SetTaskNotificationDocument);
  const attempted = useRef(new Set<string>());

  useEffect(() => {
    if (!tasks?.length) return;

    const missing = tasks.filter((task) => {
      if (!task.id || task.notificationId || task.completed || !task.dueAt) {
        return false;
      }
      return (
        new Date(task.dueAt).getTime() > Date.now() &&
        !attempted.current.has(task.id)
      );
    });

    if (!missing.length) return;

    for (const task of missing) {
      const id = task.id;
      if (!id) continue;
      attempted.current.add(id);

      void (async () => {
        const notificationId = await scheduleTaskNotification(task);
        if (!notificationId) {
          attempted.current.delete(id);
          return;
        }

        const result = await setTaskNotification({ id, notificationId });
        if (result.error) {
          console.error(result.error);
          attempted.current.delete(id);
        }
      })();
    }
  }, [tasks, setTaskNotification]);
}
