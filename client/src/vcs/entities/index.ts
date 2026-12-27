import { defineEntity, entityDefs } from "../core/entity";

defineEntity({
  type: "areas",
  label: "Area",
  schemaVersion: 1,
  title: (data) => String(data.name ?? "Untitled area"),
  fields: { description: "text" },
});
defineEntity({
  type: "projects",
  label: "Project",
  schemaVersion: 1,
  title: (data) => String(data.title ?? "Untitled project"),
  fields: { notes: "text", tagIds: "set" },
});
defineEntity({
  type: "tags",
  label: "Tag",
  schemaVersion: 1,
  title: (data) => String(data.name ?? "Untitled tag"),
  fields: {},
});
defineEntity({
  type: "tasks",
  label: "Task",
  schemaVersion: 1,
  title: (data) => String(data.title ?? "Untitled task"),
  fields: { notes: "text", tagIds: "set" },
});
defineEntity({
  type: "events",
  label: "Event",
  schemaVersion: 1,
  title: (data) => String(data.title ?? "Untitled event"),
  fields: { notes: "text", attendees: "set" },
});
defineEntity({
  type: "reminders",
  label: "Reminder",
  schemaVersion: 1,
  title: (data) => String(data.title ?? "Untitled reminder"),
  fields: { notes: "text" },
});
defineEntity({
  type: "habits",
  label: "Habit",
  schemaVersion: 1,
  title: (data) => String(data.name ?? "Untitled habit"),
  fields: { notes: "text" },
});
defineEntity({
  type: "goals",
  label: "Goal",
  schemaVersion: 1,
  title: (data) => String(data.title ?? "Untitled goal"),
  fields: { notes: "text", milestones: "set" },
});
defineEntity({
  type: "notes",
  label: "Note",
  schemaVersion: 1,
  title: (data) => String(data.title ?? "Untitled note"),
  fields: { content: "text", tagIds: "set" },
});
defineEntity({
  type: "finance_accounts",
  label: "Account",
  schemaVersion: 1,
  title: (data) => String(data.name ?? "Untitled account"),
  fields: {},
});
defineEntity({
  type: "finance_categories",
  label: "Category",
  schemaVersion: 1,
  title: (data) => String(data.name ?? "Untitled category"),
  fields: {},
});
defineEntity({
  type: "finance_transactions",
  label: "Transaction",
  schemaVersion: 1,
  title: (data) => String(data.title ?? data.note ?? data.categoryName ?? "Transaction"),
  fields: { note: "text", tagIds: "set" },
});
defineEntity({
  type: "finance_budgets",
  label: "Budget",
  schemaVersion: 1,
  title: (data) => String(data.name ?? data.categoryName ?? "Budget"),
  fields: {},
});
defineEntity({
  type: "finance_bills",
  label: "Bill",
  schemaVersion: 1,
  title: (data) => String(data.name ?? "Untitled bill"),
  fields: { notes: "text" },
});

export const VERSIONED_TYPES = entityDefs().map((def) => def.type);
export const MAX_VERSIONED_FINANCE_ACCOUNTS = 3;
export const FINANCE_ACCOUNT_TYPE = "finance_accounts";
