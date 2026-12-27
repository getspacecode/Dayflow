import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import {
  AndroidImportance,
  AndroidNotificationVisibility,
} from "expo-notifications";
import { Platform } from "react-native";
import type { Event } from "@/api/event";
import type { Habit } from "@/api/habit";
import type { Reminder } from "@/api/reminder";
import type { Task } from "@/api/task";
import { requestNotificationRefresh } from "./notificationEvents";

const CHANNEL_ID = "dayflow-reminders";
const STORAGE_KEY = "dayflow_scheduled_notifications_v1";

type PlannedNotification = {
  title: string;
  body: string;
  data: Record<string, unknown>;
  trigger: Notifications.NotificationTriggerInput;
};

type DesiredGroup = {
  signature: string;
  notifications: PlannedNotification[];
};

type StoredEntry = {
  ids: string[];
  signature: string;
};

type StoredSnooze = {
  until: string;
  dueAt: string;
};

type Store = {
  entries: Record<string, StoredEntry>;
  snoozes: Record<string, StoredSnooze>;
};

let storeCache: Store | null = null;
let storeLoading: Promise<Store> | null = null;
let queue: Promise<unknown> = Promise.resolve();
let channelPromise: Promise<void> | null = null;

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function ensureChannel() {
  if (Platform.OS !== "android") return Promise.resolve();
  if (!channelPromise) {
    channelPromise = Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Reminders & due items",
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#208AEF",
      sound: "default",
      enableVibrate: true,
      enableLights: true,
      showBadge: true,
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    })
      .then(() => undefined)
      .catch(() => {
        channelPromise = null;
      });
  }
  return channelPromise;
}

export function configureNotifications() {
  if (Platform.OS === "web") return;
  void ensureChannel();
}

async function loadStore(): Promise<Store> {
  if (storeCache) return storeCache;
  if (!storeLoading) {
    storeLoading = AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      let parsed: Partial<Store> | null = null;
      try {
        parsed = raw ? (JSON.parse(raw) as Partial<Store>) : null;
      } catch {
        parsed = null;
      }
      storeCache = {
        entries:
          parsed && typeof parsed.entries === "object" && parsed.entries
            ? parsed.entries
            : {},
        snoozes:
          parsed && typeof parsed.snoozes === "object" && parsed.snoozes
            ? parsed.snoozes
            : {},
      };
      return storeCache;
    });
  }
  return storeLoading;
}

function withStore<T>(
  operation: (store: Store, markDirty: () => void) => Promise<T>,
): Promise<T> {
  const run = queue.then(async () => {
    const store = await loadStore();
    let dirty = false;
    const markDirty = () => {
      dirty = true;
    };
    try {
      return await operation(store, markDirty);
    } finally {
      if (dirty) {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      }
    }
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function getNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === "granted";
  } catch {
    return false;
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    let status = current.status;
    if (status !== "granted") {
      const next = await Notifications.requestPermissionsAsync();
      status = next.status;
    }
    const granted = status === "granted";
    if (granted) requestNotificationRefresh(0);
    return granted;
  } catch {
    return false;
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === "granted") return true;
    if (status === "undetermined") {
      return requestNotificationPermission();
    }
    return false;
  } catch {
    return false;
  }
}

function dateTrigger(date: Date): Notifications.DateTriggerInput {
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date,
    channelId: CHANNEL_ID,
  };
}

function signatureFor(notifications: PlannedNotification[]) {
  return JSON.stringify(
    notifications.map((notification) => ({
      title: notification.title,
      body: notification.body,
      data: notification.data,
      trigger: notification.trigger,
    })),
  );
}

function buildGroup(notifications: PlannedNotification[]): DesiredGroup {
  return {
    notifications,
    signature: signatureFor(notifications),
  };
}

function parseLocalDateTime(date: string, time: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  return new Date(
    Number.isFinite(year) ? year : 1970,
    (Number.isFinite(month) ? month : 1) - 1,
    Number.isFinite(day) ? day : 1,
    Number.isFinite(hour) ? hour : 0,
    Number.isFinite(minute) ? minute : 0,
    0,
    0,
  );
}

function nextOccurrence(date: Date, repeat: string, now: Date): Date | null {
  const next = new Date(date);
  if (Number.isNaN(next.getTime())) return null;
  if (next.getTime() > now.getTime()) return next;

  const advance = () => {
    switch (repeat) {
      case "daily":
        next.setDate(next.getDate() + 1);
        break;
      case "weekdays":
        do {
          next.setDate(next.getDate() + 1);
        } while (next.getDay() === 0 || next.getDay() === 6);
        break;
      case "weekly":
        next.setDate(next.getDate() + 7);
        break;
      case "biweekly":
        next.setDate(next.getDate() + 14);
        break;
      case "monthly":
        next.setMonth(next.getMonth() + 1);
        break;
      case "yearly":
        next.setFullYear(next.getFullYear() + 1);
        break;
      default:
        return false;
    }
    return true;
  };

  for (let index = 0; index < 1000; index += 1) {
    if (next.getTime() > now.getTime()) return next;
    if (!advance()) return null;
  }
  return null;
}

function desiredTasks(tasks: Task[], store: Store) {
  const desired = new Map<string, DesiredGroup>();
  const now = Date.now();

  for (const task of tasks) {
    if (!task.id || task.completed) continue;
    const due = new Date(task.dueAt);
    if (Number.isNaN(due.getTime())) continue;
    const minutesBefore = Math.max(0, Number(task.reminder ?? 0) || 0);
    let fireAt = new Date(due.getTime() - minutesBefore * 60 * 1000);
    const snooze = store.snoozes[task.id];
    if (snooze && snooze.dueAt === due.toISOString()) {
      const snoozedUntil = new Date(snooze.until);
      if (
        !Number.isNaN(snoozedUntil.getTime()) &&
        snoozedUntil.getTime() > now
      ) {
        fireAt = snoozedUntil;
      }
    }
    if (fireAt.getTime() <= now) continue;

    const notification: PlannedNotification = {
      title: "Task reminder",
      body: task.title,
      data: { type: "task", id: task.id },
      trigger: dateTrigger(fireAt),
    };
    desired.set(`task:${task.id}`, buildGroup([notification]));
  }

  return desired;
}

function desiredEvents(events: Event[]) {
  const desired = new Map<string, DesiredGroup>();
  const now = Date.now();

  for (const event of events) {
    if (!event.id || event.reminder === null || event.reminder === undefined) {
      continue;
    }
    const start = parseLocalDateTime(
      event.date,
      event.allDay ? "09:00" : event.startTime,
    );
    if (Number.isNaN(start.getTime())) continue;
    const minutesBefore = Math.max(0, Number(event.reminder) || 0);
    const fireAt = new Date(start.getTime() - minutesBefore * 60 * 1000);
    if (fireAt.getTime() <= now) continue;

    const notification: PlannedNotification = {
      title: "Event reminder",
      body: event.title,
      data: { type: "event", id: event.id },
      trigger: dateTrigger(fireAt),
    };
    desired.set(`event:${event.id}`, buildGroup([notification]));
  }

  return desired;
}

function reminderTriggers(reminder: Reminder): Notifications.NotificationTriggerInput[] | null {
  const date = new Date(reminder.remindAt);
  if (Number.isNaN(date.getTime())) return null;
  const hour = date.getHours();
  const minute = date.getMinutes();

  switch (reminder.repeat) {
    case "daily":
      return [
        {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          channelId: CHANNEL_ID,
        },
      ];
    case "weekdays":
      return [2, 3, 4, 5, 6].map((weekday) => ({
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday,
        hour,
        minute,
        channelId: CHANNEL_ID,
      }));
    case "weekly":
      return [
        {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: date.getDay() + 1,
          hour,
          minute,
          channelId: CHANNEL_ID,
        },
      ];
    case "monthly":
      return [
        {
          type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
          day: date.getDate(),
          hour,
          minute,
          channelId: CHANNEL_ID,
        },
      ];
    case "yearly":
      return [
        {
          type: Notifications.SchedulableTriggerInputTypes.YEARLY,
          day: date.getDate(),
          month: date.getMonth(),
          hour,
          minute,
          channelId: CHANNEL_ID,
        },
      ];
    case "biweekly": {
      const next = nextOccurrence(date, reminder.repeat, new Date());
      return next ? [dateTrigger(next)] : null;
    }
    default:
      return date.getTime() > Date.now() ? [dateTrigger(date)] : null;
  }
}

function desiredReminders(reminders: Reminder[]) {
  const desired = new Map<string, DesiredGroup>();

  for (const reminder of reminders) {
    if (!reminder.id || reminder.completed) continue;
    const triggers = reminderTriggers(reminder);
    if (!triggers?.length) continue;

    const notifications = triggers.map((trigger) => ({
      title: "Reminder",
      body: reminder.title,
      data: { type: "reminder", id: reminder.id },
      trigger,
    }));
    desired.set(`reminder:${reminder.id}`, buildGroup(notifications));
  }

  return desired;
}

function parseTime(value: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (
    !Number.isFinite(hour) ||
    !Number.isFinite(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }
  return { hour, minute };
}

function desiredHabits(habits: Habit[]) {
  const desired = new Map<string, DesiredGroup>();

  for (const habit of habits) {
    if (!habit.id || !habit.reminderTime) continue;
    const time = parseTime(habit.reminderTime);
    if (!time) continue;
    const days =
      Array.isArray(habit.targetDays) && habit.targetDays.length > 0
        ? Array.from(new Set(habit.targetDays)).filter(
            (day) => Number.isInteger(day) && day >= 0 && day <= 6,
          )
        : [0, 1, 2, 3, 4, 5, 6];
    if (!days.length) continue;

    const triggers: Notifications.NotificationTriggerInput[] =
      days.length === 7
        ? [
            {
              type: Notifications.SchedulableTriggerInputTypes.DAILY,
              hour: time.hour,
              minute: time.minute,
              channelId: CHANNEL_ID,
            },
          ]
        : days.map((day) => ({
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: ((day + 1) % 7) + 1,
            hour: time.hour,
            minute: time.minute,
            channelId: CHANNEL_ID,
          }));

    const notifications = triggers.map((trigger) => ({
      title: "Habit reminder",
      body: habit.title,
      data: { type: "habit", id: habit.id },
      trigger,
    }));
    desired.set(`habit:${habit.id}`, buildGroup(notifications));
  }

  return desired;
}

async function cancelIds(ids: string[]) {
  await Promise.all(
    ids.map((id) =>
      Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined),
    ),
  );
}

async function scheduleAll(notifications: PlannedNotification[]) {
  const ids: string[] = [];
  for (const notification of notifications) {
    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: notification.title,
          body: notification.body,
          data: notification.data,
          sound: "default",
        },
        trigger: notification.trigger,
      });
      ids.push(id);
    } catch {
      // Ignore individual failures and keep scheduling the rest.
    }
  }
  return ids;
}

async function reconcileCollection(
  store: Store,
  markDirty: () => void,
  prefix: string,
  desired: Map<string, DesiredGroup>,
) {
  for (const key of Object.keys(store.entries)) {
    if (!key.startsWith(prefix) || desired.has(key)) continue;
    await cancelIds(store.entries[key].ids);
    delete store.entries[key];
    markDirty();
  }

  for (const [key, group] of desired.entries()) {
    const existing = store.entries[key];
    if (
      existing &&
      existing.signature === group.signature &&
      existing.ids.length > 0
    ) {
      continue;
    }

    if (existing) {
      await cancelIds(existing.ids);
    }
    const ids = await scheduleAll(group.notifications);
    if (ids.length > 0) {
      store.entries[key] = { ids, signature: group.signature };
    } else {
      delete store.entries[key];
    }
    markDirty();
  }
}

export async function reconcileNotifications(input: {
  tasks?: Task[];
  events?: Event[];
  reminders?: Reminder[];
  habits?: Habit[];
}): Promise<void> {
  if (Platform.OS === "web") return;
  if (!(await getNotificationPermission())) return;

  await ensureChannel();

  await withStore(async (store, markDirty) => {
    if (input.tasks) {
      await reconcileCollection(
        store,
        markDirty,
        "task:",
        desiredTasks(input.tasks, store),
      );
      const tasksById = new Map(
        input.tasks.filter((task) => task.id).map((task) => [task.id!, task]),
      );
      for (const [taskId, snooze] of Object.entries(store.snoozes)) {
        const task = tasksById.get(taskId);
        const dueIso = task ? new Date(task.dueAt).toISOString() : null;
        if (
          !task ||
          task.completed ||
          !dueIso ||
          dueIso !== snooze.dueAt ||
          new Date(snooze.until).getTime() <= Date.now()
        ) {
          delete store.snoozes[taskId];
          markDirty();
        }
      }
    }
    if (input.events) {
      await reconcileCollection(
        store,
        markDirty,
        "event:",
        desiredEvents(input.events),
      );
    }
    if (input.reminders) {
      await reconcileCollection(
        store,
        markDirty,
        "reminder:",
        desiredReminders(input.reminders),
      );
    }
    if (input.habits) {
      await reconcileCollection(
        store,
        markDirty,
        "habit:",
        desiredHabits(input.habits),
      );
    }
  });
}

export async function snoozeTaskNotification(
  task: Pick<Task, "id" | "dueAt" | "title">,
  minutes = 10,
): Promise<boolean> {
  if (!task.id) return false;
  const granted = await ensureNotificationPermission();
  if (!granted) return false;
  const due = new Date(task.dueAt);
  if (Number.isNaN(due.getTime())) return false;

  const dueIso = due.toISOString();
  const until = new Date(Date.now() + minutes * 60 * 1000).toISOString();
  await withStore(async (store, markDirty) => {
    store.snoozes[task.id!] = { until, dueAt: dueIso };
    markDirty();
  });
  requestNotificationRefresh(0);
  return true;
}

export async function cancelAllScheduledNotifications(): Promise<void> {
  if (Platform.OS === "web") return;
  await withStore(async (store, markDirty) => {
    for (const entry of Object.values(store.entries)) {
      await cancelIds(entry.ids);
    }
    store.entries = {};
    store.snoozes = {};
    markDirty();
  });
}
