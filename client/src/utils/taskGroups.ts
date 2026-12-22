import { Task } from "@/api/task";

export const TASK_FILTERS = [
  { id: "all", label: "All" },
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "nodate", label: "No date" },
  { id: "done", label: "Done" },
] as const;

export type TaskViewFilter = (typeof TASK_FILTERS)[number]["id"];

export type TaskSortBy = "dueAt" | "priority" | "createdAt" | "title";
export type TaskGroupBy = "date" | "project" | "priority" | "none";

export interface TaskFilters {
  sortBy: TaskSortBy;
  groupBy: TaskGroupBy;
  priorities: number[];
  projectIds: string[];
  tagIds: string[];
  showCompleted: boolean;
  overdueFirst: boolean;
}

export function createDefaultTaskFilters(): TaskFilters {
  return {
    sortBy: "dueAt",
    groupBy: "date",
    priorities: [],
    projectIds: [],
    tagIds: [],
    showCompleted: false,
    overdueFirst: true,
  };
}

export const DEFAULT_TASK_FILTERS = createDefaultTaskFilters();

export function cloneTaskFilters(filters: TaskFilters): TaskFilters {
  return {
    ...filters,
    priorities: [...filters.priorities],
    projectIds: [...filters.projectIds],
    tagIds: [...filters.tagIds],
  };
}

export function isDefaultTaskFilters(filters: TaskFilters): boolean {
  return (
    filters.sortBy === DEFAULT_TASK_FILTERS.sortBy &&
    filters.groupBy === DEFAULT_TASK_FILTERS.groupBy &&
    filters.priorities.length === 0 &&
    filters.projectIds.length === 0 &&
    filters.tagIds.length === 0 &&
    filters.showCompleted === DEFAULT_TASK_FILTERS.showCompleted &&
    filters.overdueFirst === DEFAULT_TASK_FILTERS.overdueFirst
  );
}

export function hasActiveFilterChips(filters: TaskFilters): boolean {
  return (
    filters.priorities.length > 0 ||
    filters.projectIds.length > 0 ||
    filters.tagIds.length > 0
  );
}

export interface ProjectFilterOption {
  id: string;
  title: string;
  color?: string;
}

export interface TagFilterOption {
  id: string;
  name: string;
}

export function getProjectFilterOptions(
  tasks: Task[] | undefined,
): ProjectFilterOption[] {
  if (!tasks?.length) return [];
  const projects = new Map<string, ProjectFilterOption>();

  for (const task of tasks) {
    const id = task.projectId ?? task.project?.id;
    if (!id || projects.has(id)) continue;
    projects.set(id, {
      id,
      title: task.project?.title ?? "Project",
      color: task.project?.color,
    });
  }

  return [...projects.values()].sort((a, b) => a.title.localeCompare(b.title));
}

export function getTagFilterOptions(
  tasks: Task[] | undefined,
): TagFilterOption[] {
  if (!tasks?.length) return [];
  const tags = new Map<string, TagFilterOption>();

  for (const task of tasks) {
    for (const tag of task.tags ?? []) {
      if (!tag.id || tags.has(tag.id)) continue;
      tags.set(tag.id, { id: tag.id, name: tag.name });
    }
  }

  return [...tags.values()].sort((a, b) => a.name.localeCompare(b.name));
}

type TimeContext = {
  now: number;
  startOfToday: number;
  startOfTomorrow: number;
  startOfDayAfterTomorrow: number;
  nextWeek: number;
};

function createTimeContext(): TimeContext {
  const nowDate = new Date();
  const now = nowDate.getTime();
  const startOfTodayDate = new Date(nowDate);
  startOfTodayDate.setHours(0, 0, 0, 0);
  const startOfToday = startOfTodayDate.getTime();
  const startOfTomorrow = startOfToday + 24 * 60 * 60 * 1000;
  const startOfDayAfterTomorrow = startOfTomorrow + 24 * 60 * 60 * 1000;

  return {
    now,
    startOfToday,
    startOfTomorrow,
    startOfDayAfterTomorrow,
    nextWeek: startOfDayAfterTomorrow + 7 * 24 * 60 * 60 * 1000,
  };
}

function parseDueAt(task: Task): number | null {
  if (!task.dueAt) return null;
  const date = new Date(task.dueAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.getTime();
}

function matchesFilters(
  task: Task,
  due: number | null,
  view: TaskViewFilter,
  filters: TaskFilters,
  time: TimeContext,
): boolean {
  const completed = !!task.completed;

  if (view === "done") {
    if (!completed) return false;
  } else {
    if (completed && !filters.showCompleted) return false;

    if (view === "today") {
      if (
        due === null ||
        due < time.startOfToday ||
        due >= time.startOfTomorrow
      ) {
        return false;
      }
    } else if (view === "upcoming") {
      if (due === null || due < time.startOfTomorrow) return false;
    } else if (view === "nodate") {
      if (due !== null) return false;
    }
  }

  if (
    filters.priorities.length > 0 &&
    !filters.priorities.includes(task.priority ?? 3)
  ) {
    return false;
  }

  if (filters.projectIds.length > 0) {
    const projectId = task.projectId ?? task.project?.id;
    if (!projectId || !filters.projectIds.includes(projectId)) return false;
  }

  if (filters.tagIds.length > 0) {
    const hasSelectedTag = task.tags?.some(
      (tag) => tag.id && filters.tagIds.includes(tag.id),
    );
    if (!hasSelectedTag) return false;
  }

  return true;
}

export function countMatchingTasks(
  allTasks: Task[] | undefined,
  view: TaskViewFilter,
  filters: TaskFilters,
): number {
  if (!allTasks?.length) return 0;

  const time = createTimeContext();
  let count = 0;

  for (const task of allTasks) {
    if (matchesFilters(task, parseDueAt(task), view, filters, time)) {
      count += 1;
    }
  }

  return count;
}

export type TaskSection = {
  title: string;
  items: Task[];
  format: "Time" | "DateTime";
};

type TaskEntry = {
  task: Task;
  due: number | null;
  created: number | null;
  title: string;
};

type TaskBucket = {
  title: string;
  order: number;
  format: "Time" | "DateTime";
  entries: TaskEntry[];
};

function compareEntries(
  a: TaskEntry,
  b: TaskEntry,
  filters: TaskFilters,
  time: TimeContext,
): number {
  if (filters.overdueFirst) {
    const aOverdue = a.due !== null && a.due < time.now && !a.task.completed;
    const bOverdue = b.due !== null && b.due < time.now && !b.task.completed;
    if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;
  }

  let result = 0;

  if (filters.sortBy === "dueAt") {
    if (a.due === null && b.due !== null) return 1;
    if (b.due === null && a.due !== null) return -1;
    if (a.due !== null && b.due !== null) result = a.due - b.due;
  } else if (filters.sortBy === "priority") {
    result = (a.task.priority ?? 3) - (b.task.priority ?? 3);
  } else if (filters.sortBy === "createdAt") {
    result = (b.created ?? 0) - (a.created ?? 0);
  } else {
    result = a.title.localeCompare(b.title);
  }

  return result || a.title.localeCompare(b.title);
}

function getDateBucket(
  due: number | null,
  time: TimeContext,
): { title: string; order: number; format: "Time" | "DateTime" } {
  if (due === null) {
    return { title: "No date", order: 5, format: "DateTime" };
  }
  if (due < time.now) {
    return { title: "Overdue", order: 0, format: "DateTime" };
  }
  if (due < time.startOfTomorrow) {
    return { title: "Today", order: 1, format: "Time" };
  }
  if (due < time.startOfDayAfterTomorrow) {
    return { title: "Tomorrow", order: 2, format: "Time" };
  }
  if (due < time.nextWeek) {
    return { title: "Next week", order: 3, format: "DateTime" };
  }
  return { title: "Later", order: 4, format: "DateTime" };
}

export function groupTasks(
  allTasks: Task[] | undefined,
  view: TaskViewFilter,
  filters: TaskFilters,
): TaskSection[] {
  if (!allTasks?.length) return [];

  const time = createTimeContext();
  const buckets = new Map<string, TaskBucket>();

  const addToBucket = (
    key: string,
    meta: { title: string; order: number; format: "Time" | "DateTime" },
    entry: TaskEntry,
  ) => {
    const existing = buckets.get(key);
    if (existing) {
      existing.entries.push(entry);
      return;
    }
    buckets.set(key, { ...meta, entries: [entry] });
  };

  for (const task of allTasks) {
    const due = parseDueAt(task);
    if (!matchesFilters(task, due, view, filters, time)) continue;

    const createdDate = task.createdAt ? new Date(task.createdAt) : null;
    const entry: TaskEntry = {
      task,
      due,
      created:
        createdDate && !Number.isNaN(createdDate.getTime())
          ? createdDate.getTime()
          : null,
      title: task.title.toLocaleLowerCase(),
    };

    if (filters.groupBy === "date") {
      const bucket = getDateBucket(due, time);
      addToBucket(bucket.title, bucket, entry);
    } else if (filters.groupBy === "project") {
      const projectId = task.projectId ?? task.project?.id;
      const title = task.project?.title ?? "No project";
      addToBucket(
        projectId ?? "__none",
        {
          title,
          order: projectId ? 0 : 1,
          format: "DateTime",
        },
        entry,
      );
    } else if (filters.groupBy === "priority") {
      const priority = task.priority ?? 3;
      addToBucket(
        `priority-${priority}`,
        {
          title: `P${priority}`,
          order: priority,
          format: "DateTime",
        },
        entry,
      );
    } else {
      addToBucket("all", { title: "", order: 0, format: "DateTime" }, entry);
    }
  }

  const sortedBuckets = [...buckets.values()].sort(
    (a, b) => a.order - b.order || a.title.localeCompare(b.title),
  );

  return sortedBuckets.map((bucket) => ({
    title: bucket.title,
    format: bucket.format,
    items: bucket.entries
      .sort((a, b) => compareEntries(a, b, filters, time))
      .map((entry) => entry.task),
  }));
}
