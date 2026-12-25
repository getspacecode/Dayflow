export type QuickCaptureType = "task" | "event" | "reminder" | "habit" | "note";

export interface CaptureProject {
  id: string;
  title: string;
  color?: string | null;
  areaId?: string | null;
}

export interface CaptureTag {
  id: string;
  name: string;
}

export interface CaptureArea {
  id: string;
  name: string;
  color?: string | null;
  icon?: string | null;
}

export interface QuickCaptureParseOptions {
  priority?: boolean;
  tags?: boolean;
  project?: boolean;
  date?: boolean;
  time?: boolean;
}

export interface ParsedQuickCapture {
  title: string;
  date: Date | null;
  explicitDate: boolean;
  explicitTime: boolean;
  priority: number;
  project: CaptureProject | null;
  tagNames: string[];
}

const WEEKDAYS: Record<string, number> = {
  sunday: 0,
  sun: 0,
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thur: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
};

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function priorityFromToken(token: string): number | null {
  const normalized = token.toLowerCase();
  if (/^[0-3]$/.test(normalized)) return Number(normalized);
  if (/^p[0-3]$/.test(normalized)) return Number(normalized.slice(1));
  if (normalized === "urgent" || normalized === "high") return 1;
  if (normalized === "medium") return 2;
  if (normalized === "low") return 3;
  return null;
}

function findProject(token: string, projects: CaptureProject[]) {
  const needle = normalize(token);
  if (!needle) return null;
  return (
    projects.find((project) => normalize(project.title) === needle) ??
    projects.find((project) => normalize(project.title).startsWith(needle)) ??
    null
  );
}

export function parseQuickCapture(
  input: string,
  projects: CaptureProject[],
  now = new Date(),
  options: QuickCaptureParseOptions = {},
): ParsedQuickCapture {
  const parsePriority = options.priority !== false;
  const parseTags = options.tags !== false;
  const parseProject = options.project !== false;
  const parseDate = options.date !== false;
  const parseTime = options.time !== false;
  let working = input;
  let date: Date | null = null;
  let explicitDate = false;
  let explicitTime = false;
  let priority = 2;
  let project: CaptureProject | null = null;
  const tagNames: string[] = [];

  if (parsePriority) {
    working = working.replace(
      /(^|\s)!([a-z0-9]+)(?=$|[\s,.;])/gi,
      (match, prefix: string, token: string) => {
        const parsed = priorityFromToken(token);
        if (parsed === null) return match;
        priority = parsed;
        return prefix;
      },
    );
  }

  if (parseTags) {
    working = working.replace(
      /(^|\s)#([a-z0-9_-]{1,30})/gi,
      (match, prefix: string, name: string) => {
        if (!tagNames.some((tag) => tag.toLowerCase() === name.toLowerCase())) {
          tagNames.push(name);
        }
        return prefix;
      },
    );
  }

  if (parseProject) {
    working = working.replace(
      /(^|\s)@([a-z0-9_-]{1,40})/gi,
      (match, prefix: string, token: string) => {
        const matched = findProject(token, projects);
        if (!matched) return match;
        project = matched;
        return prefix;
      },
    );
  }

  const setDate = (next: Date) => {
    const preservedHours = date && explicitTime ? date.getHours() : 0;
    const preservedMinutes = date && explicitTime ? date.getMinutes() : 0;
    const combined = startOfDay(next);
    if (explicitTime) {
      combined.setHours(preservedHours, preservedMinutes, 0, 0);
    }
    date = combined;
    explicitDate = true;
  };

  if (parseDate) {
    working = working.replace(
      /(^|\s)(?:on\s+)?\b(today|tonight|tomorrow)\b/gi,
      (match, prefix: string, token: string) => {
        const normalized = token.toLowerCase();
        if (normalized === "today") {
          setDate(startOfDay(now));
        } else if (normalized === "tomorrow") {
          setDate(addDays(startOfDay(now), 1));
        } else {
          const tonight = startOfDay(now);
          tonight.setHours(20, 0, 0, 0);
          setDate(tonight);
          explicitTime = true;
        }
        return prefix;
      },
    );

    working = working.replace(
      /(^|\s)\bnext\s+week\b/gi,
      (match, prefix: string) => {
        setDate(addDays(startOfDay(now), 7));
        return prefix;
      },
    );

    working = working.replace(
      /(^|\s)\bin\s+(\d{1,2})\s+days?\b/gi,
      (match, prefix: string, days: string) => {
        setDate(addDays(startOfDay(now), Number(days)));
        return prefix;
      },
    );

    working = working.replace(
      /(^|\s)\bnext\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues?|wed|thurs?|fri|sat|sun)\b/gi,
      (match, prefix: string, token: string) => {
        const target = WEEKDAYS[token.toLowerCase()];
        const delta = (target - now.getDay() + 7) % 7 || 7;
        setDate(addDays(startOfDay(now), delta));
        return prefix;
      },
    );

    working = working.replace(
      /(^|\s)(?:on\s+)?\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues?|wed|thurs?|fri|sat|sun)\b/gi,
      (match, prefix: string, token: string) => {
        const target = WEEKDAYS[token.toLowerCase()];
        const delta = (target - now.getDay() + 7) % 7;
        setDate(addDays(startOfDay(now), delta));
        return prefix;
      },
    );

    working = working.replace(
      /(^|\s)(?:on\s+)?\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b/gi,
      (match, prefix: string, month: string, day: string) => {
        const target = new Date(now.getFullYear(), MONTHS[month.toLowerCase()], Number(day));
        if (target.getTime() < startOfDay(now).getTime()) {
          target.setFullYear(target.getFullYear() + 1);
        }
        setDate(target);
        return prefix;
      },
    );

    working = working.replace(
      /(^|\s)\b(\d{4})-(\d{2})-(\d{2})\b/,
      (match, prefix: string, year: string, month: string, day: string) => {
        const target = new Date(Number(year), Number(month) - 1, Number(day));
        if (Number.isNaN(target.getTime())) return match;
        setDate(target);
        return prefix;
      },
    );
  }

  const setTime = (hours: number, minutes: number) => {
    const base = date ? new Date(date) : startOfDay(now);
    base.setHours(hours, minutes, 0, 0);
    if (!explicitDate && base.getTime() <= now.getTime()) {
      base.setDate(base.getDate() + 1);
    }
    date = base;
    explicitTime = true;
  };

  if (parseTime) {
    working = working.replace(
      /(^|\s)(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/gi,
      (match, prefix: string, hourText: string, minuteText: string | undefined, meridiem: string) => {
        let hours = Number(hourText);
        const minutes = minuteText ? Number(minuteText) : 0;
        if (hours < 1 || hours > 12 || minutes > 59) return match;
        if (meridiem.toLowerCase() === "pm" && hours !== 12) hours += 12;
        if (meridiem.toLowerCase() === "am" && hours === 12) hours = 0;
        setTime(hours, minutes);
        return prefix;
      },
    );

    working = working.replace(
      /(^|\s)(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/,
      (match, prefix: string, hours: string, minutes: string) => {
        setTime(Number(hours), Number(minutes));
        return prefix;
      },
    );

    working = working.replace(
      /(^|\s)(?:at\s+)?(noon|midnight)\b/gi,
      (match, prefix: string, token: string) => {
        setTime(token.toLowerCase() === "noon" ? 12 : 0, 0);
        return prefix;
      },
    );
  }

  const title = working
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[,;:.-]+|[,;:.-]+$/g, "")
    .trim();

  return {
    title,
    date,
    explicitDate,
    explicitTime,
    priority,
    project,
    tagNames,
  };
}

export function formatTimeKey(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

export function formatCaptureDateChip(date: Date, now = new Date()): string {
  const dayDiff = Math.round(
    (startOfDay(date).getTime() - startOfDay(now).getTime()) / 86400000,
  );
  const time = formatTimeKey(date);
  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
  if (dayDiff === 0) return `Today ${time}`;
  return `${weekday} ${time}`;
}

export function formatCaptureLanding(
  date: Date,
  type: QuickCaptureType,
  now = new Date(),
): string {
  if (type === "habit") return "Repeats every day";
  if (type === "note") return "Saved to notes";

  const dayDiff = Math.round(
    (startOfDay(date).getTime() - startOfDay(now).getTime()) / 86400000,
  );
  const time = formatTimeKey(date);
  if (dayDiff === 0) return `Lands today, ${time}`;
  if (dayDiff === 1) {
    return `Lands tomorrow, ${date.toLocaleDateString("en-US", {
      weekday: "long",
    })} ${date.getDate()}`;
  }
  return `Lands ${date.toLocaleDateString("en-US", {
    weekday: "long",
  })}, ${date.getDate()} ${date.toLocaleDateString("en-US", {
    month: "short",
  })}`;
}
