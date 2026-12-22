import { Habit, HabitCheckin } from "@/api/habit";

export const WEEKDAYS = [
  { index: 0, short: "M", label: "Monday" },
  { index: 1, short: "T", label: "Tuesday" },
  { index: 2, short: "W", label: "Wednesday" },
  { index: 3, short: "T", label: "Thursday" },
  { index: 4, short: "F", label: "Friday" },
  { index: 5, short: "S", label: "Saturday" },
  { index: 6, short: "S", label: "Sunday" },
];

export const HABIT_ICON_NAMES = [
  "book",
  "dumbbell",
  "globe",
  "coffee",
  "map",
  "sparkles",
  "target",
  "heart",
] as const;

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function habitCheckedSet(habit: Habit): Set<string> {
  return new Set(habit.checkins.map((c) => c.date));
}

export function isCheckedOn(
  checkins: HabitCheckin[],
  date: Date,
): boolean {
  const key = toDateKey(date);
  return checkins.some((c) => c.date === key);
}

export function lastNDays(count: number): Date[] {
  const days: Date[] = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  return days;
}

export function calculateStreaks(checkins: HabitCheckin[]): {
  current: number;
  best: number;
} {
  const dates = new Set(checkins.map((c) => c.date));
  if (dates.size === 0) return { current: 0, best: 0 };

  let current = 0;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  let cursor = new Date(today);
  if (!dates.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dates.has(toDateKey(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const sorted = Array.from(dates).sort();
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = parseDateKey(sorted[i - 1]);
    const curr = parseDateKey(sorted[i]);
    const diff = Math.round(
      (curr.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000),
    );
    if (diff === 1) {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 1;
    }
  }
  return { current, best };
}

export function frequencyLabel(frequency: string): string {
  return frequency === "weekly" ? "Weekly" : "Every day";
}

export function targetDaysLabel(targetDays: number[]): string {
  if (targetDays.length === 0) return "No days selected";
  if (targetDays.length === 7) return "7 days a week";
  const sorted = [...targetDays].sort((a, b) => a - b);
  return sorted
    .map((d) => WEEKDAYS[d]?.short)
    .filter(Boolean)
    .join(", ");
}

export function lastCheckinLabel(checkins: HabitCheckin[]): string {
  if (checkins.length === 0) return "Never";
  const latest = [...checkins].sort((a, b) =>
    b.date.localeCompare(a.date),
  )[0];
  const today = todayKey();
  const yesterdayDate = new Date();
  yesterdayDate.setHours(12, 0, 0, 0);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = toDateKey(yesterdayDate);

  let dayLabel = latest.date;
  if (latest.date === today) dayLabel = "Today";
  else if (latest.date === yesterday) dayLabel = "Yesterday";
  else {
    dayLabel = parseDateKey(latest.date).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year:
        parseDateKey(latest.date).getFullYear() === new Date().getFullYear()
          ? undefined
          : "numeric",
    });
  }

  if (latest.createdAt) {
    const created = new Date(latest.createdAt);
    if (!Number.isNaN(created.getTime())) {
      const hh = String(created.getHours()).padStart(2, "0");
      const mm = String(created.getMinutes()).padStart(2, "0");
      return `${dayLabel}, ${hh}:${mm}`;
    }
  }
  return dayLabel;
}

export function defaultHabitIcon(title: string): string {
  const t = title.toLowerCase();
  if (/(read|book|study|write|journal)/.test(t)) return "book";
  if (/(stretch|gym|workout|exercise|lift|yoga)/.test(t)) return "dumbbell";
  if (/(spanish|language|learn|french|german|code|practice)/.test(t)) return "globe";
  if (/(water|drink|tea|coffee)/.test(t)) return "coffee";
  if (/(walk|run|steps|hike|ride)/.test(t)) return "map";
  if (/(meditat|breathe|sleep|mindful)/.test(t)) return "sparkles";
  if (/(eat|diet|healthy|meal|fruit)/.test(t)) return "heart";
  return "target";
}

export function timeStringToDate(time: string | null | undefined): Date {
  const [h, m] = (time ?? "18:30").split(":").map(Number);
  const d = new Date();
  d.setHours(Number.isFinite(h) ? h : 18, Number.isFinite(m) ? m : 30, 0, 0);
  return d;
}

export function dateToTimeString(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}
