import { Goal, GoalMeasureType } from "@/api/goal";

export const MEASURE_OPTIONS: { id: GoalMeasureType; label: string }[] = [
  { id: "number", label: "Number" },
  { id: "percent", label: "Percent" },
  { id: "tasks_done", label: "Tasks done" },
];

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const rounded = Math.round(value * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 0.0001) {
    return Math.round(rounded).toString();
  }
  return rounded.toString();
}

export function goalUnit(goal: Pick<Goal, "measureType" | "unit">): string {
  if (goal.measureType === "percent") return "%";
  if (goal.measureType === "tasks_done") return "tasks";
  return goal.unit?.trim() ?? "";
}

export function formatWithUnit(value: number, unit: string): string {
  const formatted = formatNumber(value);
  if (!unit) return formatted;
  return unit === "%" ? `${formatted}%` : `${formatted} ${unit}`;
}

export function singularUnit(unit: string): string {
  if (!unit || unit === "%") return unit || "unit";
  if (unit.endsWith("ies")) return `${unit.slice(0, -3)}y`;
  if (unit.endsWith("s") && !unit.endsWith("ss")) return unit.slice(0, -1);
  return unit;
}

export function parseGoalDate(value: string | null): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return new Date(year, month - 1, day);
}

export function dateToGoalDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

export function daysUntilDeadline(deadline: string | null): number | null {
  const date = parseGoalDate(deadline);
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  return Math.ceil((date.getTime() - today.getTime()) / 86400000);
}

export function progressFromValues(
  start: number,
  current: number,
  target: number,
) {
  const span = target - start;
  const raw = span > 0 ? (current - start) / span : target > 0 ? current / target : 0;
  const fraction = Math.max(0, Math.min(1, raw));
  const percent = Math.round(fraction * 100);
  const left = Math.max(0, target - current);
  return { fraction, percent, left };
}

export function goalProgress(goal: Goal) {
  return progressFromValues(goal.startValue, goal.currentValue, goal.targetValue);
}

export function goalProgressLabel(goal: Goal): string {
  const unit = goalUnit(goal);
  return `${formatNumber(goal.currentValue)} of ${formatWithUnit(
    goal.targetValue,
    unit,
  )}`;
}

export function formatGoalListDeadline(deadline: string | null): string {
  const date = parseGoalDate(deadline);
  if (!date) return "No deadline";
  const label = date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
  });
  return `By ${label}`;
}

export function formatGoalDetailDeadline(deadline: string | null): string {
  const date = parseGoalDate(deadline);
  if (!date) return "No deadline";
  const label = date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  });
  const days = daysUntilDeadline(deadline);
  if (days === null) return label;
  if (days > 1) return `${label}, ${days} days left`;
  if (days === 1) return `${label}, 1 day left`;
  if (days === 0) return `${label}, due today`;
  return `${label}, ${Math.abs(days)} days overdue`;
}

function formatPaceDays(daysPerUnit: number): string {
  const rounded =
    daysPerUnit >= 10
      ? Math.ceil(daysPerUnit)
      : Math.ceil(daysPerUnit * 10) / 10;
  return formatNumber(rounded);
}

export function goalPace(goal: Goal): { title: string; subtitle: string } {
  const { left } = goalProgress(goal);
  if (left <= 0) {
    return {
      title: "Goal complete",
      subtitle: "You reached your target.",
    };
  }
  if (!goal.deadline) {
    return {
      title: "No deadline",
      subtitle: "Add a deadline to see your pace.",
    };
  }
  const days = daysUntilDeadline(goal.deadline);
  if (days === null || days <= 0) {
    return {
      title: "Deadline passed",
      subtitle: "Update the deadline or keep going to finish.",
    };
  }
  const pace = formatPaceDays(days / left);
  const unit = singularUnit(goalUnit(goal));
  const amount = unit === "%" ? "1%" : `1 ${unit}`;
  return {
    title: `${amount} every ${pace} ${pace === "1" ? "day" : "days"}`,
    subtitle: "The pace that finishes this goal on time.",
  };
}

export function goalPaceHint(
  start: number,
  target: number,
  deadline: Date | null,
  unit: string,
): string {
  const remaining = target - start;
  if (remaining <= 0) return "Starting value should be below the target.";
  if (!deadline) return "Set a deadline to see your pace.";
  const days = daysUntilDeadline(dateToGoalDate(deadline));
  if (days === null || days <= 0) return "Deadline has passed.";
  const pace = formatPaceDays(days / remaining);
  const name = singularUnit(unit);
  const amount = name === "%" ? "1%" : `1 ${name}`;
  return `Pace: ${amount} every ${pace} ${pace === "1" ? "day" : "days"} to finish on time.`;
}
