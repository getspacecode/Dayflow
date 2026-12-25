import { Reminder } from "@/api/reminder";

const DAY_MS = 24 * 60 * 60 * 1000;

export type ReminderGroupKey =
  | "today"
  | "tomorrow"
  | "week"
  | "later"
  | "completed";

export type ReminderGroup = {
  key: ReminderGroupKey;
  label: string;
  items: Reminder[];
};

export function padTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}

export function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function dayDiff(date: Date, from = new Date()): number {
  return Math.round(
    (startOfDay(date).getTime() - startOfDay(from).getTime()) / DAY_MS,
  );
}

export function formatRelative(date: Date, now = new Date()): string {
  const minutes = Math.round((date.getTime() - now.getTime()) / 60000);
  const abs = Math.abs(minutes);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;

  let value: string;
  if (hours > 0 && mins > 0) value = `${hours} h ${mins} min`;
  else if (hours > 0) value = `${hours} h`;
  else value = `${Math.max(1, mins)} min`;

  return minutes >= 0 ? `In ${value}` : `Overdue by ${value}`;
}

function repeatPrefix(repeat: string): string {
  switch (repeat) {
    case "daily":
      return "Every day";
    case "weekdays":
      return "Every weekday";
    case "weekly":
      return "Weekly";
    case "biweekly":
      return "Every 2 weeks";
    case "monthly":
      return "Monthly";
    case "yearly":
      return "Yearly";
    default:
      return "Once";
  }
}

export function formatReminderRepeat(repeat: string): string {
  switch (repeat) {
    case "daily":
      return "Every day";
    case "weekdays":
      return "Every weekday";
    case "weekly":
      return "Every week";
    case "biweekly":
      return "Every 2 weeks";
    case "monthly":
      return "Every month";
    case "yearly":
      return "Every year";
    default:
      return "Does not repeat";
  }
}

export function reminderSubtitle(reminder: Reminder): string {
  const date = new Date(reminder.remindAt);
  if (Number.isNaN(date.getTime())) return "Once";
  const diff = dayDiff(date);

  if (reminder.repeat === "never") {
    if (diff === 0) return formatRelative(date);
    if (diff < 0) return `Overdue, ${padTime(date)}`;
    return `Once, ${padTime(date)}`;
  }

  if (reminder.repeat === "weekly") {
    const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
    return `Every ${weekday}, ${padTime(date)}`;
  }

  if (reminder.repeat === "biweekly") {
    const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
    return `Every other ${weekday}, ${padTime(date)}`;
  }

  return `${repeatPrefix(reminder.repeat)}, ${padTime(date)}`;
}

export function reminderLeftLabel(reminder: Reminder): string {
  const date = new Date(reminder.remindAt);
  if (Number.isNaN(date.getTime())) return "";
  const diff = dayDiff(date);
  if (diff <= 1) return padTime(date);
  if (diff > 1 && diff < 7) {
    return date.toLocaleDateString("en-US", { weekday: "short" });
  }
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

export function reminderCompletedSubtitle(reminder: Reminder): string {
  const date = new Date(reminder.completedAt ?? reminder.remindAt);
  if (Number.isNaN(date.getTime())) return "Completed";
  const diff = dayDiff(date);
  const time = padTime(date);
  if (diff === 0) return `Completed today, ${time}`;
  if (diff === -1) return `Completed yesterday, ${time}`;
  return `Completed ${date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  })}, ${time}`;
}

export function groupReminders(reminders: Reminder[]): ReminderGroup[] {
  const now = new Date();
  const active = reminders
    .filter((reminder) => !reminder.completed)
    .slice()
    .sort(
      (a, b) =>
        new Date(a.remindAt).getTime() - new Date(b.remindAt).getTime(),
    );
  const completed = reminders
    .filter((reminder) => reminder.completed)
    .slice()
    .sort((a, b) => {
      const aTime = new Date(a.completedAt ?? a.remindAt).getTime();
      const bTime = new Date(b.completedAt ?? b.remindAt).getTime();
      return bTime - aTime;
    });

  const groups: Record<ReminderGroupKey, Reminder[]> = {
    today: [],
    tomorrow: [],
    week: [],
    later: [],
    completed,
  };

  for (const reminder of active) {
    const date = new Date(reminder.remindAt);
    if (Number.isNaN(date.getTime())) continue;
    const diff = dayDiff(date, now);
    if (diff <= 0) groups.today.push(reminder);
    else if (diff === 1) groups.tomorrow.push(reminder);
    else if (diff < 7) groups.week.push(reminder);
    else groups.later.push(reminder);
  }

  const labels: Record<ReminderGroupKey, string> = {
    today: "Today",
    tomorrow: "Tomorrow",
    week: "This week",
    later: "Later",
    completed: "Completed",
  };

  return (Object.keys(groups) as ReminderGroupKey[])
    .filter((key) => groups[key].length > 0)
    .map((key) => ({ key, label: labels[key], items: groups[key] }));
}

export function reminderDetailDate(reminder: Reminder): string {
  const date = new Date(reminder.remindAt);
  if (Number.isNaN(date.getTime())) return "";
  const diff = dayDiff(date);
  if (diff === 0) return `Today, ${formatRelative(date).toLowerCase()}`;
  if (diff === 1) return `Tomorrow, ${padTime(date)}`;
  if (diff === -1) return `Yesterday, ${padTime(date)}`;
  return `${date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  })}, ${padTime(date)}`;
}

export function remindAtFromParts(
  date: Date,
  hours: number,
  minutes: number,
): Date {
  const next = new Date(date);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

export function isSameMinute(a: Date, b: Date): boolean {
  return (
    Math.abs(a.getTime() - b.getTime()) < 60 * 1000
  );
}
