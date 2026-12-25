import { Event } from "@/api/event";
import { Reminder } from "@/api/reminder";
import { Task } from "@/api/task";

export type CalendarItemType = "event" | "task" | "reminder";
export type CalendarFilter = "all" | CalendarItemType;
export type CalendarView = "week" | "month";

export interface CalendarItem {
  key: string;
  id: string;
  type: CalendarItemType;
  title: string;
  subtitle: string;
  dateKey: string;
  allDay: boolean;
  startMinutes: number | null;
  endMinutes: number | null;
}

export const CALENDAR_WEEKDAYS = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
];

const TYPE_ORDER: Record<CalendarItemType, number> = {
  event: 0,
  task: 1,
  reminder: 2,
};

const DAY_MS = 24 * 60 * 60 * 1000;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function toCalendarDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseCalendarDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function addCalendarDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

export function startOfCalendarWeek(date: Date): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (next.getDay() + 6) % 7;
  next.setDate(next.getDate() - offset);
  return next;
}

export function getCalendarWeekDates(date: Date): Date[] {
  const start = startOfCalendarWeek(date);
  return Array.from({ length: 7 }, (_, index) => addCalendarDays(start, index));
}

export function getCalendarMonthDates(date: Date): Date[] {
  const firstOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = startOfCalendarWeek(firstOfMonth);
  return Array.from({ length: 42 }, (_, index) => addCalendarDays(start, index));
}

export function formatCalendarMonth(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "long" });
}

export function formatCalendarAgendaDate(date: Date): string {
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  return `${weekday} ${date.getDate()}`;
}

export function formatCalendarDaySheetTitle(date: Date): string {
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  const month = date.toLocaleDateString("en-US", { month: "long" });
  return `${weekday} ${date.getDate()} ${month}`;
}

export function formatMinutesAsTime(minutes: number): string {
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60) % 24;
  const mins = ((rounded % 60) + 60) % 60;
  return `${pad(hours)}:${pad(mins)}`;
}

function parseTimeToMinutes(value: string): number | null {
  const parts = value.split(":").map(Number);
  if (parts.length < 2) return null;
  const [hours, minutes] = parts;
  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

export function formatCalendarItemTime(item: CalendarItem): string {
  if (item.allDay) return "All day";
  if (item.startMinutes === null) return "";
  return formatMinutesAsTime(item.startMinutes);
}

export function formatCalendarItemDuration(item: CalendarItem): string | null {
  if (
    item.type !== "event" ||
    item.allDay ||
    item.startMinutes === null ||
    item.endMinutes === null
  ) {
    return null;
  }
  const total = item.endMinutes - item.startMinutes;
  if (total <= 0) return null;
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours} h`;
  return `${hours} h ${mins} min`;
}

function dayKeyDiff(startKey: string, targetKey: string): number {
  const [sy, sm, sd] = startKey.split("-").map(Number);
  const [ty, tm, td] = targetKey.split("-").map(Number);
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(sy, sm - 1, sd)) / DAY_MS,
  );
}

export function eventOccursOnDate(event: Event, date: Date): boolean {
  const eventDate = parseCalendarDateKey(event.date);
  if (Number.isNaN(eventDate.getTime())) return false;
  return eventOccursOn(
    toCalendarDateKey(eventDate),
    event,
    date,
    toCalendarDateKey(date),
  );
}

function eventOccursOn(
  startKey: string,
  event: Event,
  date: Date,
  dateKey: string,
): boolean {
  if (dateKey < startKey) return false;

  const repeat = event.repeat ?? "never";
  if (repeat === "never") return dateKey === startKey;

  const diff = dayKeyDiff(startKey, dateKey);
  const startDate = parseCalendarDateKey(startKey);

  switch (repeat) {
    case "daily":
      return true;
    case "weekdays":
      return date.getDay() >= 1 && date.getDay() <= 5;
    case "weekly":
      return diff % 7 === 0;
    case "biweekly":
      return diff % 14 === 0;
    case "monthly":
      return date.getDate() === startDate.getDate();
    case "yearly":
      return (
        date.getMonth() === startDate.getMonth() &&
        date.getDate() === startDate.getDate()
      );
    default:
      return false;
  }
}

function eventSubtitle(event: Event): string {
  return (
    event.location?.trim() ||
    event.project?.title ||
    event.area?.name ||
    ""
  );
}

function taskSubtitle(task: Task): string {
  return task.project?.title ?? task.area?.name ?? "";
}

function reminderSubtitle(reminder: Reminder): string {
  const repeat = reminder.repeat ?? "never";
  const date = new Date(reminder.remindAt);
  const weekday = Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", { weekday: "long" });

  switch (repeat) {
    case "daily":
      return "Every day";
    case "weekdays":
      return "Every weekday";
    case "weekly":
      return weekday ? `Every ${weekday}` : "Every week";
    case "biweekly":
      return weekday ? `Every other ${weekday}` : "Every 2 weeks";
    case "monthly":
      return "Every month";
    case "yearly":
      return "Every year";
    default:
      return reminder.project?.title ?? "Once";
  }
}

function compareCalendarItems(a: CalendarItem, b: CalendarItem): number {
  if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
  if (
    a.startMinutes !== null &&
    b.startMinutes !== null &&
    a.startMinutes !== b.startMinutes
  ) {
    return a.startMinutes - b.startMinutes;
  }
  if (a.type !== b.type) return TYPE_ORDER[a.type] - TYPE_ORDER[b.type];
  return a.title.localeCompare(b.title);
}

export function buildCalendarItemsByDate(
  events: Event[] | undefined,
  tasks: Task[] | undefined,
  reminders: Reminder[] | undefined,
  dates: Date[],
): Map<string, CalendarItem[]> {
  const result = new Map<string, CalendarItem[]>();
  const dateKeys = dates.map(toCalendarDateKey);
  const dateKeySet = new Set(dateKeys);

  const push = (item: CalendarItem) => {
    const list = result.get(item.dateKey);
    if (list) {
      list.push(item);
      return;
    }
    result.set(item.dateKey, [item]);
  };

  for (const task of tasks ?? []) {
    if (task.completed || !task.id) continue;
    const due = new Date(task.dueAt);
    if (Number.isNaN(due.getTime())) continue;
    const dateKey = toCalendarDateKey(due);
    if (!dateKeySet.has(dateKey)) continue;

    const hours = due.getHours();
    const minutes = due.getMinutes();
    const allDay = hours === 0 && minutes === 0;
    push({
      key: `task-${task.id}-${dateKey}`,
      id: task.id,
      type: "task",
      title: task.title,
      subtitle: taskSubtitle(task),
      dateKey,
      allDay,
      startMinutes: allDay ? null : hours * 60 + minutes,
      endMinutes: null,
    });
  }

  for (const reminder of reminders ?? []) {
    if (reminder.completed) continue;
    const remindAt = new Date(reminder.remindAt);
    if (Number.isNaN(remindAt.getTime())) continue;
    const dateKey = toCalendarDateKey(remindAt);
    if (!dateKeySet.has(dateKey)) continue;
    push({
      key: `reminder-${reminder.id}-${dateKey}`,
      id: reminder.id,
      type: "reminder",
      title: reminder.title,
      subtitle: reminderSubtitle(reminder),
      dateKey,
      allDay: false,
      startMinutes: remindAt.getHours() * 60 + remindAt.getMinutes(),
      endMinutes: null,
    });
  }

  for (const event of events ?? []) {
    if (!event.id) continue;
    const eventDate = parseCalendarDateKey(event.date);
    if (Number.isNaN(eventDate.getTime())) continue;
    const startKey = toCalendarDateKey(eventDate);
    const startMinutes = event.allDay
      ? null
      : parseTimeToMinutes(event.startTime);
    const endMinutes = event.allDay
      ? null
      : parseTimeToMinutes(event.endTime);
    const subtitle = eventSubtitle(event);

    dates.forEach((date, index) => {
      const dateKey = dateKeys[index];
      if (!eventOccursOn(startKey, event, date, dateKey)) return;
      push({
        key: `event-${event.id}-${dateKey}`,
        id: event.id,
        type: "event",
        title: event.title,
        subtitle,
        dateKey,
        allDay: event.allDay,
        startMinutes,
        endMinutes,
      });
    });
  }

  for (const list of result.values()) {
    list.sort(compareCalendarItems);
  }

  return result;
}

export function filterCalendarItemsByType(
  itemsByDate: Map<string, CalendarItem[]>,
  filter: CalendarFilter,
): Map<string, CalendarItem[]> {
  if (filter === "all") return itemsByDate;
  const filtered = new Map<string, CalendarItem[]>();
  for (const [dateKey, items] of itemsByDate.entries()) {
    const next = items.filter((item) => item.type === filter);
    if (next.length > 0) filtered.set(dateKey, next);
  }
  return filtered;
}

export function formatCalendarDaySummary(
  items: CalendarItem[],
  filter: CalendarFilter,
): string {
  const counts: Record<CalendarItemType, number> = {
    event: 0,
    task: 0,
    reminder: 0,
  };
  for (const item of items) counts[item.type] += 1;

  const types: CalendarItemType[] =
    filter === "all" ? ["event", "task", "reminder"] : [filter];
  const labels: Record<CalendarItemType, [string, string]> = {
    event: ["event", "events"],
    task: ["task", "tasks"],
    reminder: ["reminder", "reminders"],
  };

  const parts = types
    .filter((type) => counts[type] > 0)
    .map((type) => {
      const count = counts[type];
      return `${count} ${labels[type][count === 1 ? 0 : 1]}`;
    });

  if (parts.length === 0) return "Nothing scheduled";
  return parts.join(", ");
}
