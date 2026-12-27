import {
  createRecord,
  findRecord,
  getGuestProfile,
  listRecords,
  newId,
  nowIso,
  saveGuestProfile,
  softDeleteRecord,
  updateRecord,
  type LocalEntity,
  type LocalRecord,
} from "./db";
import { MAX_VERSIONED_FINANCE_ACCOUNTS } from "@/vcs/entities";

type Vars = Record<string, any> | undefined;

function active(entity: LocalEntity) {
  return listRecords(entity);
}

function byId(records: LocalRecord[]) {
  return new Map(records.map((record) => [record.id, record]));
}

function find(entity: LocalEntity, id: unknown) {
  if (typeof id !== "string" || !id) return null;
  return findRecord(entity, id);
}

function notify(type: string, title: string, body: string) {
  createRecord("notifications", { type, title, body, readAt: null });
}

function round(value: number, digits = 2) {
  const factor = 10 ** digits;
  return Math.round((Number(value) || 0) * factor) / factor;
}

function mapTasks(tasks: LocalRecord[], projects: Map<string, LocalRecord>, areas: Map<string, LocalRecord>, tags: Map<string, LocalRecord>) {
  return tasks.map((task) => {
    const project = task.projectId ? projects.get(task.projectId) : null;
    const area = task.areaId ? areas.get(task.areaId) : null;
    const tagIds: string[] = Array.isArray(task.tagIds) ? task.tagIds : [];
    return {
      ...task,
      completed: Boolean(task.completed),
      priority: task.priority ?? 0,
      reminder: task.reminder ?? 0,
      repeat: task.repeat ?? "never",
      project: project
        ? { id: project.id, title: project.title, color: project.color }
        : null,
      area: area ? { id: area.id, name: area.name, color: area.color } : null,
      tags: tagIds
        .map((tagId) => tags.get(tagId))
        .filter(Boolean)
        .map((tag) => ({ id: tag!.id, name: tag!.name })),
    };
  });
}

function projectSummary(
  project: LocalRecord,
  tasks: LocalRecord[],
  area: LocalRecord | null,
  includeTasks = false,
  allAreas?: Map<string, LocalRecord>,
  allTags?: Map<string, LocalRecord>,
  allProjects?: Map<string, LocalRecord>,
) {
  const projectTasks = tasks.filter((task) => task.projectId === project.id);
  return {
    ...project,
    area: area ? { id: area.id, name: area.name, color: area.color } : null,
    areaName: area?.name ?? "",
    done: projectTasks.filter((task) => task.completed).length,
    total: projectTasks.length,
    tasks:
      includeTasks && allAreas && allTags && allProjects
        ? mapTasks(projectTasks, allProjects, allAreas, allTags)
        : projectTasks.map((task) => ({
            id: task.id,
            title: task.title,
            dueAt: task.dueAt ?? null,
            completed: Boolean(task.completed),
          })),
  };
}

function getAreasData() {
  const areas = active("areas");
  const projects = active("projects");
  const tasks = active("tasks");
  const notes = active("notes");
  return areas.map((area) => {
    const areaProjects = projects.filter((project) => project.areaId === area.id);
    const areaTasks = tasks.filter((task) => task.areaId === area.id);
    return {
      ...area,
      projectsCount: areaProjects.length,
      openItemsCount: areaTasks.filter((task) => !task.completed).length,
      notesCount: notes.filter((note) => note.areaId === area.id).length,
      projects: areaProjects.map((project) =>
        projectSummary(project, tasks, area),
      ),
      unprojectedTasks: areaTasks
        .filter((task) => !task.projectId)
        .map((task) => ({
          id: task.id,
          title: task.title,
          dueAt: task.dueAt ?? null,
          completed: Boolean(task.completed),
        })),
      notes: notes
        .filter((note) => note.areaId === area.id)
        .map((note) => ({
          id: note.id,
          title: note.title,
          content: note.content ?? "",
          updatedAt: note.updatedAt,
        })),
    };
  });
}

function getProjectsData() {
  const projects = active("projects");
  const tasks = active("tasks");
  const areas = byId(active("areas"));
  const allAreas = areas;
  const allTags = byId(active("tags"));
  const allProjects = byId(projects);
  return projects.map((project) =>
    projectSummary(
      project,
      tasks,
      project.areaId ? areas.get(project.areaId) ?? null : null,
      true,
      allAreas,
      allTags,
      allProjects,
    ),
  );
}

function getProject(id: unknown) {
  const project = find("projects", id);
  if (!project) return null;
  const tasks = active("tasks");
  const areas = byId(active("areas"));
  const tags = byId(active("tags"));
  const projects = byId(active("projects"));
  return projectSummary(
    project,
    tasks,
    project.areaId ? areas.get(project.areaId) ?? null : null,
    true,
    areas,
    tags,
    projects,
  );
}

function getTagsData() {
  const tasks = active("tasks");
  return active("tags").map((tag) => ({
    ...tag,
    taskCount: tasks.filter(
      (task) => Array.isArray(task.tagIds) && task.tagIds.includes(tag.id),
    ).length,
  }));
}

function getTasksData() {
  return mapTasks(
    active("tasks"),
    byId(active("projects")),
    byId(active("areas")),
    byId(active("tags")),
  );
}

function getEventsData() {
  const projects = byId(active("projects"));
  const areas = byId(active("areas"));
  return active("events").map((event) => ({
    ...event,
    allDay: Boolean(event.allDay),
    reminder: event.reminder ?? 0,
    repeat: event.repeat ?? "never",
    attendees: Array.isArray(event.attendees) ? event.attendees : [],
    project: event.projectId
      ? { ...(projects.get(event.projectId) ?? {}) }
      : null,
    area: event.areaId ? { ...(areas.get(event.areaId) ?? {}) } : null,
  }));
}

function normalizeAttendees(attendees: unknown) {
  if (!Array.isArray(attendees)) return [];
  return attendees
    .map((item) => {
      if (typeof item === "string") {
        const name = item.trim();
        return name ? { id: newId(), name } : null;
      }
      if (item && typeof item === "object" && "name" in item) {
        const name = String((item as any).name).trim();
        return name
          ? {
              id: (item as any).id || newId(),
              name,
            }
          : null;
      }
      return null;
    })
    .filter(Boolean);
}

function mapReminders() {
  const projects = byId(active("projects"));
  return active("reminders").map((reminder) => ({
    ...reminder,
    completed: Boolean(reminder.completed),
    repeat: reminder.repeat ?? "never",
    project: reminder.projectId
      ? (() => {
          const project = projects.get(reminder.projectId);
          return project
            ? { id: project.id, title: project.title, color: project.color }
            : null;
        })()
      : null,
  }));
}

function getHabitsData() {
  const areas = byId(active("areas"));
  return active("habits").map((habit) => ({
    ...habit,
    icon: habit.icon ?? "target",
    frequency: habit.frequency ?? "daily",
    targetDays: Array.isArray(habit.targetDays) ? habit.targetDays : [0, 1, 2, 3, 4, 5, 6],
    reminderTime: habit.reminderTime ?? null,
    area: habit.areaId ? (areas.get(habit.areaId) ?? null) : null,
    checkins: (Array.isArray(habit.checkins) ? habit.checkins : [])
      .slice()
      .sort((a: any, b: any) => String(a.date).localeCompare(String(b.date))),
  }));
}

function getGoalsData() {
  const areas = byId(active("areas"));
  const projects = byId(active("projects"));
  return active("goals").map((goal) => ({
    ...goal,
    measureType: goal.measureType ?? "number",
    targetValue: Number(goal.targetValue ?? 1),
    startValue: Number(goal.startValue ?? 0),
    currentValue: Number(goal.currentValue ?? 0),
    area: goal.areaId ? (areas.get(goal.areaId) ?? null) : null,
    project: goal.projectId ? (projects.get(goal.projectId) ?? null) : null,
  }));
}

function getNotesData() {
  const areas = byId(active("areas"));
  return active("notes").map((note) => ({
    ...note,
    content: note.content ?? "",
    area: note.areaId ? (areas.get(note.areaId) ?? null) : null,
  }));
}

function accountBalances(accounts: LocalRecord[], transactions: LocalRecord[]) {
  const map = new Map<string, number>();
  for (const account of accounts) {
    let balance = Number(account.startingBalance ?? 0);
    for (const tx of transactions) {
      const amount = Number(tx.amount ?? 0);
      if (tx.accountId === account.id) {
        if (tx.type === "income") balance += amount;
        if (tx.type === "expense") balance -= amount;
      }
      if (tx.type === "transfer") {
        if (tx.toAccountId === account.id) balance += amount;
        if (tx.fromAccountId === account.id) balance -= amount;
      }
    }
    map.set(account.id, round(balance));
  }
  return map;
}

function getFinanceData() {
  const accounts = active("finance_accounts");
  const categories = active("finance_categories");
  const transactions = active("finance_transactions");
  const budgets = active("finance_budgets");
  const bills = active("finance_bills");
  const balances = accountBalances(accounts, transactions);
  const accountsOut = accounts.map((account) => ({
    ...account,
    startingBalance: Number(account.startingBalance ?? 0),
    includeInTotal: Boolean(account.includeInTotal),
    balance: balances.get(account.id) ?? 0,
  }));
  const accountMap = byId(accountsOut);
  const categoryMap = byId(categories);
  const transactionsOut = transactions.map((tx) => ({
    ...tx,
    amount: Number(tx.amount ?? 0),
    title: tx.title ?? "",
    category: tx.categoryId ? (categoryMap.get(tx.categoryId) ?? null) : null,
    account: tx.accountId ? (accountMap.get(tx.accountId) ?? null) : null,
    fromAccount: tx.fromAccountId
      ? (accountMap.get(tx.fromAccountId) ?? null)
      : null,
    toAccount: tx.toAccountId ? (accountMap.get(tx.toAccountId) ?? null) : null,
  }));
  const budgetsOut = budgets.map((budget) => ({
    ...budget,
    limitAmount: Number(budget.limitAmount ?? 0),
    alertThreshold: Number(budget.alertThreshold ?? 85),
    carryOver: Boolean(budget.carryOver),
    category: budget.categoryId
      ? (categoryMap.get(budget.categoryId) ?? null)
      : null,
  }));
  const billsOut = bills.map((bill) => ({
    ...bill,
    amount: Number(bill.amount ?? 0),
    reminderDays: Number(bill.reminderDays ?? 1),
    category: bill.categoryId ? (categoryMap.get(bill.categoryId) ?? null) : null,
    account: bill.accountId ? (accountMap.get(bill.accountId) ?? null) : null,
  }));
  return {
    financeAccounts: accountsOut,
    financeCategories: categories,
    financeTransactions: transactionsOut,
    financeBudgets: budgetsOut,
    financeBills: billsOut,
  };
}

function getNotificationsData() {
  return active("notifications")
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function getDashboardData() {
  const finance = getFinanceData();
  return {
    dashboardStats: {
      areasCount: active("areas").length,
      projectsCount: active("projects").length,
      tagsCount: active("tags").length,
      goalsCount: active("goals").length,
    },
    tasks: getTasksData(),
    habits: getHabitsData(),
    reminders: mapReminders(),
    notes: getNotesData(),
    financeAccounts: finance.financeAccounts,
    financeTransactions: finance.financeTransactions,
    financeBudgets: finance.financeBudgets,
  };
}

function getGlobalSearchData() {
  const projects = byId(active("projects"));
  const areas = byId(active("areas"));
  const tasks = byId(active("tags"));
  return {
    tasks: getTasksData(),
    events: getEventsData(),
    notes: getNotesData(),
    projects: getProjectsData(),
    reminders: mapReminders(),
    habits: getHabitsData(),
    goals: getGoalsData(),
    financeAccounts: [],
    tags: Array.from(tasks.values()),
    areas: Array.from(areas.values()),
    projectsMap: projects,
  };
}

function getQuickCaptureData() {
  return {
    projects: active("projects"),
    tags: active("tags"),
    areas: active("areas"),
    events: getEventsData().map((event: LocalRecord) => ({
      id: event.id,
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      allDay: event.allDay,
      repeat: event.repeat,
    })),
  };
}

function createArea(v: any) {
  const area = createRecord("areas", {
    name: String(v.name ?? "").trim(),
    color: v.color ?? "#6366F1",
    icon: v.icon ?? "folder",
  });
  return area;
}

function deleteTasksCascade(entity: LocalEntity, predicate: (record: LocalRecord) => boolean) {
  for (const record of active(entity).filter(predicate)) {
    softDeleteRecord(entity, record.id);
  }
}

function deleteArea(id: string) {
  const area = find("areas", id);
  if (!area) throw new Error("Area not found.");
  deleteTasksCascade("projects", (project) => project.areaId === id);
  deleteTasksCascade("tasks", (task) => task.areaId === id);
  for (const note of active("notes").filter((item) => item.areaId === id)) {
    updateRecord("notes", note.id, { areaId: null });
  }
  for (const habit of active("habits").filter((item) => item.areaId === id)) {
    updateRecord("habits", habit.id, { areaId: null });
  }
  for (const goal of active("goals").filter((item) => item.areaId === id)) {
    updateRecord("goals", goal.id, { areaId: null });
  }
  softDeleteRecord("areas", id);
}

function deleteProject(id: string) {
  const project = find("projects", id);
  if (!project) throw new Error("Project not found.");
  deleteTasksCascade("tasks", (task) => task.projectId === id);
  deleteTasksCascade("events", (event) => event.projectId === id);
  for (const reminder of active("reminders").filter((item) => item.projectId === id)) {
    updateRecord("reminders", reminder.id, { projectId: null });
  }
  for (const goal of active("goals").filter((item) => item.projectId === id)) {
    updateRecord("goals", goal.id, { projectId: null });
  }
  softDeleteRecord("projects", id);
}

function createTask(v: any) {
  let areaId = v.areaId ?? null;
  if (v.projectId) {
    const project = find("projects", v.projectId);
    if (!project) throw new Error("Project or area not found.");
    areaId = project.areaId;
  }
  if (areaId && !find("areas", areaId)) {
    throw new Error("Project or area not found.");
  }
  const task = createRecord("tasks", {
    title: String(v.title ?? "").trim(),
    note: v.note ?? null,
    dueAt: v.dueAt ?? nowIso(),
    priority: Number(v.priority ?? 0),
    projectId: v.projectId ?? null,
    areaId,
    reminder: Number(v.reminder ?? 0),
    repeat: v.repeat ?? "never",
    completed: Boolean(v.completed ?? false),
    notificationId: null,
    tagIds: Array.isArray(v.tags) ? v.tags : [],
  });
  notify("task", "Task created", task.title);
  return task;
}

function updateTask(id: string, v: any) {
  const existing = find("tasks", id);
  if (!existing) throw new Error("Task not found.");
  let areaId = v.areaId !== undefined ? v.areaId : existing.areaId;
  if (v.projectId) {
    const project = find("projects", v.projectId);
    if (!project) throw new Error("Project or area not found.");
    areaId = project.areaId;
  }
  if (areaId && !find("areas", areaId)) {
    throw new Error("Project or area not found.");
  }
  const patch: Record<string, any> = {
    title: v.title !== undefined ? String(v.title).trim() : existing.title,
    note: v.note !== undefined ? v.note : existing.note,
    dueAt: v.dueAt !== undefined ? v.dueAt : existing.dueAt,
    priority: v.priority !== undefined ? Number(v.priority) : existing.priority,
    reminder: v.reminder !== undefined ? Number(v.reminder) : existing.reminder,
    repeat: v.repeat !== undefined ? v.repeat : existing.repeat,
    projectId: v.projectId !== undefined ? v.projectId : existing.projectId,
    areaId,
  };
  if (v.completed !== undefined) patch.completed = Boolean(v.completed);
  if (v.tags !== undefined) patch.tagIds = Array.isArray(v.tags) ? v.tags : [];
  const task = updateRecord("tasks", id, patch);
  notify("task", "Task updated", task.title);
  return task;
}

function deleteTag(id: string) {
  const tag = find("tags", id);
  if (!tag) throw new Error("Tag not found.");
  for (const task of active("tasks")) {
    if (Array.isArray(task.tagIds) && task.tagIds.includes(id)) {
      updateRecord("tasks", task.id, {
        tagIds: task.tagIds.filter((tagId: string) => tagId !== id),
      });
    }
  }
  softDeleteRecord("tags", id);
}

function normalizeAttendeesForSave(value: unknown, existing?: unknown) {
  if (value === undefined) return existing ?? [];
  return normalizeAttendees(value);
}

function createEvent(v: any) {
  const event = createRecord("events", {
    title: String(v.title ?? "").trim(),
    note: v.note ?? null,
    date: v.date,
    startTime: v.startTime,
    endTime: v.endTime,
    allDay: Boolean(v.allDay ?? false),
    location: v.location ?? null,
    reminder: Number(v.reminder ?? 0),
    repeat: v.repeat ?? "never",
    notificationId: null,
    projectId: v.projectId ?? null,
    areaId: v.areaId ?? null,
    attendees: normalizeAttendees(v.attendees ?? []),
  });
  notify("event", "Event created", event.title);
  return event;
}

function updateEvent(id: string, v: any) {
  const existing = find("events", id);
  if (!existing) throw new Error("Event not found.");
  const event = updateRecord("events", id, {
    title: v.title !== undefined ? String(v.title).trim() : existing.title,
    note: v.note !== undefined ? v.note : existing.note,
    date: v.date !== undefined ? v.date : existing.date,
    startTime: v.startTime !== undefined ? v.startTime : existing.startTime,
    endTime: v.endTime !== undefined ? v.endTime : existing.endTime,
    allDay: v.allDay !== undefined ? Boolean(v.allDay) : existing.allDay,
    location: v.location !== undefined ? v.location : existing.location,
    reminder: v.reminder !== undefined ? Number(v.reminder) : existing.reminder,
    repeat: v.repeat !== undefined ? v.repeat : existing.repeat,
    projectId: v.projectId !== undefined ? v.projectId : existing.projectId,
    areaId: v.areaId !== undefined ? v.areaId : existing.areaId,
    attendees: normalizeAttendeesForSave(v.attendees, existing.attendees),
  });
  notify("event", "Event updated", event.title);
  return event;
}

function nextReminderDate(remindAt: string, repeat: string) {
  const date = new Date(remindAt);
  switch (repeat) {
    case "daily":
      date.setDate(date.getDate() + 1);
      return date.toISOString();
    case "weekdays": {
      date.setDate(date.getDate() + 1);
      while (date.getDay() === 0 || date.getDay() === 6) {
        date.setDate(date.getDate() + 1);
      }
      return date.toISOString();
    }
    case "weekly":
      date.setDate(date.getDate() + 7);
      return date.toISOString();
    case "biweekly":
      date.setDate(date.getDate() + 14);
      return date.toISOString();
    case "monthly":
      date.setMonth(date.getMonth() + 1);
      return date.toISOString();
    case "yearly":
      date.setFullYear(date.getFullYear() + 1);
      return date.toISOString();
    default:
      return null;
  }
}

function createReminder(v: any) {
  const reminder = createRecord("reminders", {
    title: String(v.title ?? "").trim(),
    note: v.note ?? null,
    remindAt: v.remindAt,
    repeat: v.repeat ?? "never",
    completed: false,
    completedAt: null,
    projectId: v.projectId ?? null,
  });
  notify("reminder", "Reminder created", reminder.title);
  return reminder;
}

function completeReminder(id: string) {
  const existing = find("reminders", id);
  if (!existing) throw new Error("Reminder not found.");
  const next = existing.repeat && existing.repeat !== "never"
    ? nextReminderDate(existing.remindAt, existing.repeat)
    : null;
  const reminder = updateRecord("reminders", id, next
    ? { remindAt: next, completed: false, completedAt: null }
    : { completed: true, completedAt: nowIso() });
  notify("reminder", "Reminder completed", reminder.title);
  return reminder;
}

function createHabit(v: any) {
  return createRecord("habits", {
    title: String(v.title ?? "").trim(),
    icon: v.icon ?? "target",
    frequency: v.frequency ?? "daily",
    targetDays: Array.isArray(v.targetDays) ? v.targetDays : [0, 1, 2, 3, 4, 5, 6],
    reminderTime: v.reminderTime ?? null,
    areaId: v.areaId ?? null,
    checkins: [],
  });
}

function updateHabit(id: string, v: any) {
  const existing = find("habits", id);
  if (!existing) throw new Error("Habit not found.");
  return updateRecord("habits", id, {
    title: v.title !== undefined ? String(v.title).trim() : existing.title,
    icon: v.icon !== undefined ? v.icon : existing.icon,
    frequency: v.frequency !== undefined ? v.frequency : existing.frequency,
    targetDays: v.targetDays !== undefined ? v.targetDays : existing.targetDays,
    reminderTime:
      v.reminderTime !== undefined ? v.reminderTime : existing.reminderTime,
    areaId: v.areaId !== undefined ? v.areaId : existing.areaId,
  });
}

function toggleHabitCheckin(id: string, date: string) {
  const existing = find("habits", id);
  if (!existing) throw new Error("Habit not found.");
  const checkins: any[] = Array.isArray(existing.checkins)
    ? existing.checkins
    : [];
  const found = checkins.some((checkin) => checkin.date === date);
  const next = found
    ? checkins.filter((checkin) => checkin.date !== date)
    : [...checkins, { id: newId(), date, createdAt: nowIso() }];
  const habit = updateRecord("habits", id, { checkins: next });
  if (!found) notify("habit", "Habit checked in", habit.title);
  return habit;
}

function createGoal(v: any) {
  const start = Number(v.startValue ?? 0);
  const target = Number(v.targetValue ?? 1);
  if (start > target) throw new Error("Starting value cannot be greater than the target.");
  return createRecord("goals", {
    title: String(v.title ?? "").trim(),
    measureType: v.measureType ?? "number",
    targetValue: target,
    startValue: start,
    currentValue: start,
    unit: v.unit ?? null,
    note: null,
    deadline: v.deadline ?? null,
    areaId: v.areaId ?? null,
    projectId: v.projectId ?? null,
  });
}

function updateGoal(id: string, v: any) {
  const existing = find("goals", id);
  if (!existing) throw new Error("Goal not found.");
  const target = v.targetValue !== undefined && v.targetValue !== null
    ? Number(v.targetValue)
    : Number(existing.targetValue ?? 1);
  const start = v.startValue !== undefined && v.startValue !== null
    ? Number(v.startValue)
    : Number(existing.startValue ?? 0);
  if (start > target) throw new Error("Starting value cannot be greater than the target.");
  return updateRecord("goals", id, {
    title: v.title !== undefined ? String(v.title).trim() : existing.title,
    measureType: v.measureType !== undefined && v.measureType !== null ? v.measureType : existing.measureType,
    targetValue: target,
    startValue: start,
    currentValue: Math.min(Number(existing.currentValue ?? 0), target),
    unit: v.unit !== undefined ? v.unit : existing.unit,
    deadline: v.deadline !== undefined ? v.deadline : existing.deadline,
    areaId: v.areaId !== undefined ? v.areaId : existing.areaId,
    projectId: v.projectId !== undefined ? v.projectId : existing.projectId,
  });
}

function createNote(v: any) {
  return createRecord("notes", {
    title: String(v.title ?? "").trim(),
    content: v.content ?? "",
    areaId: v.areaId ?? null,
  });
}

function defaultOtherCategory(type: string) {
  return active("finance_categories").find(
    (category) => category.type === type && category.name === "Other",
  );
}

function createFinanceAccount(v: any) {
  if (active("finance_accounts").length >= MAX_VERSIONED_FINANCE_ACCOUNTS) {
    throw new Error(`You can have up to ${MAX_VERSIONED_FINANCE_ACCOUNTS} finance accounts.`);
  }
  return createRecord("finance_accounts", {
    name: String(v.name ?? "").trim(),
    type: v.type ?? "card",
    startingBalance: Number(v.startingBalance ?? 0),
    color: v.color ?? "#6366F1",
    currency: v.currency ?? "EUR",
    includeInTotal: v.includeInTotal ?? true,
  });
}

function updateFinanceAccount(id: string, v: any) {
  const existing = find("finance_accounts", id);
  if (!existing) throw new Error("Account not found.");
  return updateRecord("finance_accounts", id, {
    name: v.name !== undefined ? String(v.name).trim() : existing.name,
    type: v.type !== undefined && v.type !== null ? v.type : existing.type,
    startingBalance:
      v.startingBalance !== undefined && v.startingBalance !== null
        ? Number(v.startingBalance)
        : existing.startingBalance,
    color: v.color ?? existing.color,
    currency: v.currency ?? existing.currency,
    includeInTotal:
      v.includeInTotal !== undefined ? Boolean(v.includeInTotal) : existing.includeInTotal,
  });
}

function createFinanceCategory(v: any) {
  return createRecord("finance_categories", {
    name: String(v.name ?? "").trim(),
    type: v.type ?? "expense",
    icon: v.icon ?? "more-horizontal",
    color: v.color ?? "#9CA3AF",
  });
}

function updateFinanceCategory(id: string, v: any) {
  const existing = find("finance_categories", id);
  if (!existing) throw new Error("Category not found.");
  return updateRecord("finance_categories", id, {
    name: v.name !== undefined ? String(v.name).trim() : existing.name,
    type: v.type ?? existing.type,
    icon: v.icon ?? existing.icon,
    color: v.color ?? existing.color,
  });
}

function normalizeTransaction(v: any, existing?: LocalRecord) {
  const type = v.type ?? existing?.type ?? "expense";
  const amount = Number(v.amount ?? existing?.amount ?? 0);
  if (!(amount > 0)) throw new Error("Amount must be greater than zero.");
  const title = v.title !== undefined ? String(v.title ?? "").trim() : existing?.title ?? "";
  const note = v.note !== undefined ? v.note : existing?.note ?? null;
  const occurredAt = v.occurredAt ?? existing?.occurredAt ?? nowIso();
  const repeat = v.repeat ?? existing?.repeat ?? "never";
  let categoryId = v.categoryId !== undefined ? v.categoryId : existing?.categoryId ?? null;
  let accountId = v.accountId !== undefined ? v.accountId : existing?.accountId ?? null;
  let fromAccountId =
    v.fromAccountId !== undefined ? v.fromAccountId : existing?.fromAccountId ?? null;
  let toAccountId =
    v.toAccountId !== undefined ? v.toAccountId : existing?.toAccountId ?? null;

  if (type === "transfer") {
    if (!fromAccountId || !toAccountId) {
      throw new Error("Choose both accounts for a transfer.");
    }
    if (fromAccountId === toAccountId) {
      throw new Error("Choose two different accounts for a transfer.");
    }
    if (!find("finance_accounts", fromAccountId) || !find("finance_accounts", toAccountId)) {
      throw new Error("Account not found.");
    }
    categoryId = null;
    accountId = null;
  } else {
    if (!accountId) throw new Error("Choose an account.");
    if (!find("finance_accounts", accountId)) throw new Error("Account not found.");
    fromAccountId = null;
    toAccountId = null;
    if (!categoryId) {
      categoryId = defaultOtherCategory(type)?.id ?? null;
    } else {
      const category = find("finance_categories", categoryId);
      if (!category) throw new Error("Category not found.");
      if (category.type !== type) {
        throw new Error("Choose a category that matches this transaction type.");
      }
    }
  }

  return {
    type,
    amount: round(amount),
    title,
    note,
    occurredAt,
    repeat,
    categoryId,
    accountId,
    fromAccountId,
    toAccountId,
  };
}

function createFinanceBudget(v: any) {
  if (!find("finance_categories", v.categoryId)) throw new Error("Category not found.");
  if (!(Number(v.limitAmount) > 0)) throw new Error("Limit must be greater than zero.");
  return createRecord("finance_budgets", {
    categoryId: v.categoryId,
    limitAmount: round(Number(v.limitAmount)),
    period: v.period ?? "monthly",
    alertThreshold: Number(v.alertThreshold ?? 85),
    carryOver: Boolean(v.carryOver ?? false),
    startsOn: v.startsOn ?? null,
  });
}

function updateFinanceBudget(id: string, v: any) {
  const existing = find("finance_budgets", id);
  if (!existing) throw new Error("Budget not found.");
  if (v.categoryId && !find("finance_categories", v.categoryId)) {
    throw new Error("Category not found.");
  }
  if (v.limitAmount !== undefined && !(Number(v.limitAmount) > 0)) {
    throw new Error("Limit must be greater than zero.");
  }
  return updateRecord("finance_budgets", id, {
    categoryId: v.categoryId ?? existing.categoryId,
    limitAmount: v.limitAmount !== undefined ? round(Number(v.limitAmount)) : existing.limitAmount,
    period: v.period ?? existing.period,
    alertThreshold:
      v.alertThreshold !== undefined && v.alertThreshold !== null
        ? Number(v.alertThreshold)
        : existing.alertThreshold,
    carryOver: v.carryOver !== undefined ? Boolean(v.carryOver) : existing.carryOver,
    startsOn: v.startsOn !== undefined ? v.startsOn : existing.startsOn,
  });
}

function createFinanceBill(v: any) {
  if (v.categoryId && !find("finance_categories", v.categoryId)) {
    throw new Error("Category not found.");
  }
  if (v.accountId && !find("finance_accounts", v.accountId)) {
    throw new Error("Account not found.");
  }
  return createRecord("finance_bills", {
    name: String(v.name ?? "").trim(),
    amount: round(Number(v.amount ?? 0)),
    categoryId: v.categoryId ?? null,
    accountId: v.accountId ?? null,
    repeat: v.repeat ?? "monthly",
    nextDue: v.nextDue,
    reminderDays: Number(v.reminderDays ?? 1),
  });
}

function updateFinanceBill(id: string, v: any) {
  const existing = find("finance_bills", id);
  if (!existing) throw new Error("Bill not found.");
  if (v.categoryId && !find("finance_categories", v.categoryId)) {
    throw new Error("Category not found.");
  }
  if (v.accountId && !find("finance_accounts", v.accountId)) {
    throw new Error("Account not found.");
  }
  return updateRecord("finance_bills", id, {
    name: v.name !== undefined ? String(v.name).trim() : existing.name,
    amount: v.amount !== undefined ? round(Number(v.amount)) : existing.amount,
    categoryId: v.categoryId !== undefined ? v.categoryId : existing.categoryId,
    accountId: v.accountId !== undefined ? v.accountId : existing.accountId,
    repeat: v.repeat ?? existing.repeat,
    nextDue: v.nextDue ?? existing.nextDue,
    reminderDays:
      v.reminderDays !== undefined && v.reminderDays !== null
        ? Number(v.reminderDays)
        : existing.reminderDays,
  });
}

function deleteFinanceAccount(id: string) {
  const account = find("finance_accounts", id);
  if (!account) throw new Error("Account not found.");
  const usedByTx = active("finance_transactions").some(
    (tx) =>
      tx.accountId === id || tx.fromAccountId === id || tx.toAccountId === id,
  );
  if (usedByTx) throw new Error("This account has transactions. Delete those transactions first.");
  if (active("finance_bills").some((bill) => bill.accountId === id)) {
    throw new Error("This account is used by a bill. Move the bill first.");
  }
  softDeleteRecord("finance_accounts", id);
}

function deleteFinanceCategory(id: string) {
  const category = find("finance_categories", id);
  if (!category) throw new Error("Category not found.");
  if (String(category.name).toLowerCase() === "other") {
    throw new Error("The Other category cannot be deleted.");
  }
  let fallback = active("finance_categories").find(
    (item) => item.type === category.type && item.name === "Other" && item.id !== id,
  );
  if (!fallback) {
    fallback = createFinanceCategory({
      name: "Other",
      type: category.type,
      icon: "more-horizontal",
      color: "#9CA3AF",
    });
  }
  for (const tx of active("finance_transactions").filter((item) => item.categoryId === id)) {
    updateRecord("finance_transactions", tx.id, { categoryId: fallback.id });
  }
  for (const bill of active("finance_bills").filter((item) => item.categoryId === id)) {
    updateRecord("finance_bills", bill.id, { categoryId: fallback.id });
  }
  deleteTasksCascade("finance_budgets", (budget) => budget.categoryId === id);
  softDeleteRecord("finance_categories", id);
}

function executeLocalMutation(name: string, v: any) {
  switch (name) {
    case "UpdateProfile": {
      const current = getGuestProfile();
      const photo = v.profilePhotoBase64
        ? `data:${v.profilePhotoMimeType ?? "image/jpeg"};base64,${v.profilePhotoBase64}`
        : current.profile_photo_url;
      const user = saveGuestProfile({
        name: String(v.name ?? current.name),
        email: String(v.email ?? current.email),
        profile_photo_url: photo,
      });
      return { updateProfile: user };
    }
    case "Logout":
      return { logout: true };
    case "DeleteAccount":
      return { deleteAccount: true };
    case "CreateArea":
      return { createArea: createArea(v) };
    case "UpdateArea": {
      const existing = find("areas", v.id);
      if (!existing) throw new Error("Area not found.");
      return {
        updateArea: updateRecord("areas", v.id, {
          ...(v.name !== undefined && v.name !== null ? { name: v.name } : {}),
          ...(v.color !== undefined && v.color !== null ? { color: v.color } : {}),
          ...(v.icon !== undefined && v.icon !== null ? { icon: v.icon } : {}),
        }),
      };
    }
    case "DeleteArea":
      deleteArea(v.id);
      return { deleteArea: true };
    case "CreateProject": {
      if (v.areaId && !find("areas", v.areaId)) throw new Error("Area not found.");
      return {
        createProject: createRecord("projects", {
          title: String(v.title ?? "").trim(),
          desc: v.desc ?? null,
          color: v.color ?? "#6366F1",
          status: v.status ?? "active",
          startAt: nowIso(),
          dueAt: v.dueAt ?? null,
          completedAt: null,
          areaId: v.areaId,
        }),
      };
    }
    case "UpdateProject": {
      const existing = find("projects", v.id);
      if (!existing) throw new Error("Project not found.");
      return {
        updateProject: updateRecord("projects", v.id, {
          title: v.title !== undefined ? String(v.title).trim() : existing.title,
          desc: v.desc !== undefined ? v.desc : existing.desc,
          color: v.color ?? existing.color,
          status: v.status ?? existing.status,
          areaId: v.areaId ?? existing.areaId,
          dueAt: v.dueAt !== undefined ? v.dueAt : existing.dueAt,
        }),
      };
    }
    case "DeleteProject":
    case "Project":
      deleteProject(v.id);
      return { deleteProject: true };
    case "CreateTag": {
      const clean = String(v.name ?? "").trim();
      const existing = active("tags").find(
        (tag) => tag.name.toLowerCase() === clean.toLowerCase(),
      );
      if (existing) return { createTag: existing };
      return { createTag: createRecord("tags", { name: clean }) };
    }
    case "UpdateTag": {
      const existing = find("tags", v.id);
      if (!existing) throw new Error("Tag not found.");
      return { updateTag: updateRecord("tags", v.id, { name: String(v.name ?? "").trim() }) };
    }
    case "DeleteTag":
      deleteTag(v.id);
      return { deleteTag: true };
    case "CreateTask":
    case "QuickCaptureTask":
      return { createTask: createTask(v) };
    case "UpdateTask":
      return { updateTask: updateTask(v.id, v) };
    case "DeleteTask":
      if (!find("tasks", v.id)) throw new Error("Task not found.");
      softDeleteRecord("tasks", v.id);
      return { deleteTask: true };
    case "CompleteTask": {
      if (!find("tasks", v.id)) throw new Error("Task not found.");
      updateRecord("tasks", v.id, { completed: Boolean(v.completed) });
      return { completeTask: true };
    }
    case "SetTaskNotification": {
      if (!find("tasks", v.id)) throw new Error("Task not found.");
      return {
        setTaskNotificationId: updateRecord("tasks", v.id, {
          notificationId: v.notificationId ?? null,
        }),
      };
    }
    case "CreateEvent":
      return { createEvent: createEvent(v) };
    case "UpdateEvent":
      return { updateEvent: updateEvent(v.id, v) };
    case "DeleteEvent":
      if (!find("events", v.id)) throw new Error("Event not found.");
      softDeleteRecord("events", v.id);
      return { deleteEvent: true };
    case "CreateReminder":
      return { createReminder: createReminder(v) };
    case "UpdateReminder": {
      const existing = find("reminders", v.id);
      if (!existing) throw new Error("Reminder not found.");
      return {
        updateReminder: updateRecord("reminders", v.id, {
          title: v.title !== undefined ? v.title : existing.title,
          note: v.note !== undefined ? v.note : existing.note,
          remindAt: v.remindAt ?? existing.remindAt,
          repeat: v.repeat ?? existing.repeat,
          projectId: v.projectId !== undefined ? v.projectId : existing.projectId,
        }),
      };
    }
    case "DeleteReminder":
      if (!find("reminders", v.id)) throw new Error("Reminder not found.");
      softDeleteRecord("reminders", v.id);
      return { deleteReminder: true };
    case "CompleteReminder":
      return { completeReminder: completeReminder(v.id) };
    case "SnoozeReminder": {
      const existing = find("reminders", v.id);
      if (!existing) throw new Error("Reminder not found.");
      return {
        snoozeReminder: updateRecord("reminders", v.id, {
          remindAt: v.until,
          completed: false,
          completedAt: null,
        }),
      };
    }
    case "CreateHabit":
      return { createHabit: createHabit(v) };
    case "UpdateHabit":
      return { updateHabit: updateHabit(v.id, v) };
    case "DeleteHabit":
      if (!find("habits", v.id)) throw new Error("Habit not found.");
      softDeleteRecord("habits", v.id);
      return { deleteHabit: true };
    case "ToggleHabitCheckin":
      return { toggleHabitCheckin: toggleHabitCheckin(v.id, v.date) };
    case "CreateGoal":
      return { createGoal: createGoal(v) };
    case "UpdateGoal":
      return { updateGoal: updateGoal(v.id, v) };
    case "DeleteGoal":
      if (!find("goals", v.id)) throw new Error("Goal not found.");
      softDeleteRecord("goals", v.id);
      return { deleteGoal: true };
    case "UpdateGoalProgress": {
      const existing = find("goals", v.id);
      if (!existing) throw new Error("Goal not found.");
      const currentValue = Number(v.currentValue);
      if (currentValue > Number(existing.targetValue ?? 1)) {
        throw new Error("Progress cannot be greater than the target.");
      }
      const goal = updateRecord("goals", v.id, {
        currentValue,
        ...(v.note !== undefined ? { note: v.note } : {}),
      });
      notify("goal", "Goal progress updated", goal.title);
      return { updateGoalProgress: goal };
    }
    case "CreateNote":
      return { createNote: createNote(v) };
    case "UpdateNote": {
      const existing = find("notes", v.id);
      if (!existing) throw new Error("Note not found.");
      return {
        updateNote: updateRecord("notes", v.id, {
          title: v.title !== undefined ? String(v.title).trim() : existing.title,
          content: v.content !== undefined ? v.content ?? "" : existing.content,
          areaId: v.areaId !== undefined ? v.areaId : existing.areaId,
        }),
      };
    }
    case "DeleteNote":
      if (!find("notes", v.id)) throw new Error("Note not found.");
      softDeleteRecord("notes", v.id);
      return { deleteNote: true };
    case "CreateFinanceAccount":
      return { createFinanceAccount: createFinanceAccount(v) };
    case "UpdateFinanceAccount":
      return { updateFinanceAccount: updateFinanceAccount(v.id, v) };
    case "DeleteFinanceAccount":
      deleteFinanceAccount(v.id);
      return { deleteFinanceAccount: true };
    case "CreateFinanceCategory":
      return { createFinanceCategory: createFinanceCategory(v) };
    case "UpdateFinanceCategory":
      return { updateFinanceCategory: updateFinanceCategory(v.id, v) };
    case "DeleteFinanceCategory":
      deleteFinanceCategory(v.id);
      return { deleteFinanceCategory: true };
    case "CreateFinanceTransaction":
      return {
        createFinanceTransaction: createRecord(
          "finance_transactions",
          normalizeTransaction(v),
        ),
      };
    case "UpdateFinanceTransaction": {
      const existing = find("finance_transactions", v.id);
      if (!existing) throw new Error("Transaction not found.");
      return {
        updateFinanceTransaction: updateRecord(
          "finance_transactions",
          v.id,
          normalizeTransaction(v, existing),
        ),
      };
    }
    case "DeleteFinanceTransaction":
      if (!find("finance_transactions", v.id)) throw new Error("Transaction not found.");
      softDeleteRecord("finance_transactions", v.id);
      return { deleteFinanceTransaction: true };
    case "CreateFinanceBudget":
      return { createFinanceBudget: createFinanceBudget(v) };
    case "UpdateFinanceBudget":
      return { updateFinanceBudget: updateFinanceBudget(v.id, v) };
    case "DeleteFinanceBudget":
      if (!find("finance_budgets", v.id)) throw new Error("Budget not found.");
      softDeleteRecord("finance_budgets", v.id);
      return { deleteFinanceBudget: true };
    case "CreateFinanceBill":
      return { createFinanceBill: createFinanceBill(v) };
    case "UpdateFinanceBill":
      return { updateFinanceBill: updateFinanceBill(v.id, v) };
    case "DeleteFinanceBill":
      if (!find("finance_bills", v.id)) throw new Error("Bill not found.");
      softDeleteRecord("finance_bills", v.id);
      return { deleteFinanceBill: true };
    case "MarkNotificationRead": {
      const existing = find("notifications", v.id);
      if (!existing) throw new Error("Notification not found.");
      const readAt = existing.readAt ?? nowIso();
      return {
        markNotificationRead: updateRecord("notifications", v.id, { readAt }),
      };
    }
    case "MarkAllNotificationsRead": {
      for (const notification of active("notifications").filter((item) => !item.readAt)) {
        updateRecord("notifications", notification.id, { readAt: nowIso() });
      }
      return { markAllNotificationsRead: true };
    }
    case "DeleteNotification":
      if (!find("notifications", v.id)) throw new Error("Notification not found.");
      softDeleteRecord("notifications", v.id);
      return { deleteNotification: true };
    default:
      throw new Error(`Unsupported local mutation: ${name}`);
  }
}

function executeLocalQuery(name: string, v: any) {
  switch (name) {
    case "Me":
      return { me: getGuestProfile() };
    case "Areas":
    case "AreasList":
    case "AreaOptions":
      return { areas: getAreasData() };
    case "Area":
      return { area: getAreasData().find((area) => area.id === v.id) ?? null };
    case "Projects":
    case "ProjectsList":
    case "ProjectOptions":
      return { projects: getProjectsData() };
    case "Project":
    case "ProjectDetails":
      return { project: getProject(v.id) };
    case "Tags":
    case "TagsList":
      return { tags: getTagsData() };
    case "Tasks":
      return { tasks: getTasksData() };
    case "Task":
      return { task: getTasksData().find((task) => task.id === v.id) ?? null };
    case "Events":
      return { events: getEventsData() };
    case "Event":
      return { event: getEventsData().find((event) => event.id === v.id) ?? null };
    case "Reminders":
      return { reminders: mapReminders() };
    case "Reminder":
      return {
        reminder: mapReminders().find((reminder) => reminder.id === v.id) ?? null,
      };
    case "Habits":
      return { habits: getHabitsData() };
    case "Habit":
      return { habit: getHabitsData().find((habit) => habit.id === v.id) ?? null };
    case "Goals":
      return { goals: getGoalsData() };
    case "Goal":
      return { goal: getGoalsData().find((goal) => goal.id === v.id) ?? null };
    case "Notes":
      return { notes: getNotesData() };
    case "Note":
      return { note: getNotesData().find((note) => note.id === v.id) ?? null };
    case "NoteAreas":
      return { areas: active("areas") };
    case "FinanceData": {
      const data = getFinanceData();
      return data;
    }
    case "FinanceTransaction": {
      const data = getFinanceData();
      return {
        financeTransaction:
          data.financeTransactions.find((tx) => tx.id === v.id) ?? null,
      };
    }
    case "FinanceAccount": {
      const data = getFinanceData();
      return {
        financeAccount:
          data.financeAccounts.find((account) => account.id === v.id) ?? null,
      };
    }
    case "FinanceBudget": {
      const data = getFinanceData();
      return {
        financeBudget:
          data.financeBudgets.find((budget) => budget.id === v.id) ?? null,
      };
    }
    case "FinanceBill": {
      const data = getFinanceData();
      return {
        financeBill:
          data.financeBills.find((bill) => bill.id === v.id) ?? null,
      };
    }
    case "Notifications":
      return { notifications: getNotificationsData() };
    case "DashboardStats":
      return getDashboardData();
    case "GlobalSearch":
      return getGlobalSearchData();
    case "QuickCaptureData":
      return getQuickCaptureData();
    case "FilterOptions":
      return {
        projects: active("projects"),
        tags: active("tags"),
      };
    default:
      return undefined;
  }
}

export async function executeLocalOperation(
  kind: string,
  name: string,
  variables: Vars,
): Promise<Record<string, any>> {
  const result =
    kind === "mutation"
      ? executeLocalMutation(name, variables ?? {})
      : executeLocalQuery(name, variables ?? {});
  if (!result) {
    throw new Error(`Unsupported local operation: ${name}`);
  }
  return result;
}
