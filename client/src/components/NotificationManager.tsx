import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { router } from "expo-router";
import { useQuery } from "urql";
import * as Notifications from "expo-notifications";
import { EventsQuery, type Event } from "@/api/event";
import { HabitsQuery, type Habit } from "@/api/habit";
import { RemindersQuery, type Reminder } from "@/api/reminder";
import { TasksQuery, type Task } from "@/api/task";
import { useAuth } from "@/context/AuthContext";
import {
  configureNotifications,
  ensureNotificationPermission,
  getNotificationPermission,
  reconcileNotifications,
} from "@/data/notifications";
import {
  requestNotificationRefresh,
  subscribeNotificationRefresh,
} from "@/data/notificationEvents";

export default function NotificationManager() {
  const { user, isGuest } = useAuth();
  const [refreshTick, setRefreshTick] = useState(0);

  const [{ data: tasksData }, reexecuteTasks] = useQuery<{ tasks: Task[] }>({
    query: TasksQuery,
    requestPolicy: "network-only",
  });
  const [{ data: eventsData }, reexecuteEvents] = useQuery<{
    events: Event[];
  }>({
    query: EventsQuery,
    requestPolicy: "network-only",
  });
  const [{ data: remindersData }, reexecuteReminders] = useQuery<{
    reminders: Reminder[];
  }>({
    query: RemindersQuery,
    requestPolicy: "network-only",
  });
  const [{ data: habitsData }, reexecuteHabits] = useQuery<{ habits: Habit[] }>({
    query: HabitsQuery,
    requestPolicy: "network-only",
  });

  const tasks = tasksData?.tasks;
  const events = eventsData?.events;
  const reminders = remindersData?.reminders;
  const habits = habitsData?.habits;

  useEffect(() => {
    configureNotifications();
    const unsubscribe = subscribeNotificationRefresh(() =>
      setRefreshTick((tick) => tick + 1),
    );
    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") requestNotificationRefresh(0);
    });
    const responseSub =
      Platform.OS === "web"
        ? null
        : Notifications.addNotificationResponseReceivedListener((response) => {
            const data = response.notification.request.content.data as
              | { type?: string; id?: string }
              | undefined;
            if (!data?.id) return;
            if (data.type === "task") {
              router.push(`/(tabs)/tasks/${data.id}` as any);
            } else if (data.type === "event") {
              router.push(`/(tabs)/events/${data.id}` as any);
            } else if (data.type === "reminder") {
              router.push(`/(tabs)/profile/reminders/${data.id}` as any);
            } else if (data.type === "habit") {
              router.push(`/(tabs)/profile/habits/${data.id}` as any);
            }
          });

    return () => {
      unsubscribe();
      appStateSub.remove();
      responseSub?.remove();
    };
  }, []);

  useEffect(() => {
    if (refreshTick === 0) return;
    reexecuteTasks({ requestPolicy: "network-only" });
    reexecuteEvents({ requestPolicy: "network-only" });
    reexecuteReminders({ requestPolicy: "network-only" });
    reexecuteHabits({ requestPolicy: "network-only" });
  }, [refreshTick, reexecuteTasks, reexecuteEvents, reexecuteReminders, reexecuteHabits]);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (await getNotificationPermission()) return;
      const hasItems = Boolean(
        tasks?.some((task) => !task.completed) ||
          events?.length ||
          reminders?.some((reminder) => !reminder.completed) ||
          habits?.length,
      );
      if (!hasItems || !active) return;
      const granted = await ensureNotificationPermission();
      if (granted && active) requestNotificationRefresh(0);
    })();
    return () => {
      active = false;
    };
  }, [tasks, events, reminders, habits, user?.id, isGuest]);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (!(await getNotificationPermission())) return;
      if (!active) return;
      await reconcileNotifications({ tasks, events, reminders, habits });
    })();
    return () => {
      active = false;
    };
  }, [tasks, events, reminders, habits]);

  return null;
}
