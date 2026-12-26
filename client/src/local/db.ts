import { openDatabaseSync, type SQLiteDatabase } from "expo-sqlite";

export type LocalEntity =
  | "areas"
  | "projects"
  | "tags"
  | "tasks"
  | "events"
  | "reminders"
  | "habits"
  | "goals"
  | "notes"
  | "finance_accounts"
  | "finance_categories"
  | "finance_transactions"
  | "finance_budgets"
  | "finance_bills"
  | "notifications";

export const SYNC_ENTITIES: LocalEntity[] = [
  "areas",
  "projects",
  "tags",
  "tasks",
  "events",
  "reminders",
  "habits",
  "goals",
  "notes",
  "finance_accounts",
  "finance_categories",
  "finance_transactions",
  "finance_budgets",
  "finance_bills",
  "notifications",
];

export type LocalRecord = Record<string, any> & {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

type Row = {
  entity: string;
  id: string;
  data: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  dirty: number;
};

let database: SQLiteDatabase | null = null;
let initialized = false;

export function newId(): string {
  const bytes = new Uint8Array(16);
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
    .slice(6, 8)
    .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

function getDb() {
  if (!database) {
    database = openDatabaseSync("dayflow-local.db");
  }
  return database;
}

export function initLocalDb() {
  if (initialized) return;
  const db = getDb();
  db.execSync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS records (
      entity TEXT NOT NULL,
      id TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      dirty INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (entity, id)
    );
    CREATE INDEX IF NOT EXISTS idx_records_entity_updated
      ON records (entity, updated_at);
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  initialized = true;
  seedGuestData();
}

function rowToRecord(row: Row): LocalRecord {
  let data: Record<string, any> = {};
  try {
    data = JSON.parse(row.data);
  } catch {
    data = {};
  }
  return {
    ...data,
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function toData(record: Record<string, any>) {
  const { id, createdAt, updatedAt, deletedAt, ...rest } = record;
  void id;
  void createdAt;
  void updatedAt;
  void deletedAt;
  return JSON.stringify(rest);
}

export function getMeta(key: string): string | null {
  initLocalDb();
  const row = getDb().getFirstSync<{ value: string }>(
    "SELECT value FROM meta WHERE key = ?",
    key,
  );
  return row?.value ?? null;
}

export function setMeta(key: string, value: string) {
  initLocalDb();
  getDb().runSync(
    "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
    key,
    value,
  );
}

export function listRecords(
  entity: LocalEntity,
  options: { includeDeleted?: boolean } = {},
): LocalRecord[] {
  initLocalDb();
  const rows = getDb().getAllSync<Row>(
    options.includeDeleted
      ? "SELECT * FROM records WHERE entity = ? ORDER BY updated_at DESC"
      : "SELECT * FROM records WHERE entity = ? AND deleted_at IS NULL ORDER BY updated_at DESC",
    entity,
  );
  return rows.map(rowToRecord);
}

export function listDeletedRecords(entity: LocalEntity): LocalRecord[] {
  initLocalDb();
  const rows = getDb().getAllSync<Row>(
    "SELECT * FROM records WHERE entity = ? AND deleted_at IS NOT NULL ORDER BY updated_at DESC",
    entity,
  );
  return rows.map(rowToRecord);
}

export function findRecord(
  entity: LocalEntity,
  id: string,
  options: { includeDeleted?: boolean } = {},
): LocalRecord | null {
  if (!id) return null;
  initLocalDb();
  const row = getDb().getFirstSync<Row>(
    "SELECT * FROM records WHERE entity = ? AND id = ?",
    entity,
    id,
  );
  if (!row) return null;
  const record = rowToRecord(row);
  if (!options.includeDeleted && record.deletedAt) return null;
  return record;
}

export function putRecord(
  entity: LocalEntity,
  record: Record<string, any>,
  options: { dirty?: boolean } = {},
) {
  initLocalDb();
  const timestamp = nowIso();
  const full: LocalRecord = {
    ...record,
    id: record.id || newId(),
    createdAt: record.createdAt || timestamp,
    updatedAt: record.updatedAt || timestamp,
    deletedAt: record.deletedAt ?? null,
  };
  getDb().runSync(
    `INSERT OR REPLACE INTO records
      (entity, id, data, created_at, updated_at, deleted_at, dirty)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
    entity,
    full.id,
    toData(full),
    full.createdAt,
    full.updatedAt,
    full.deletedAt,
    options.dirty === false ? 0 : 1,
  );
  return full;
}

export function createRecord(entity: LocalEntity, data: Record<string, any>) {
  const timestamp = nowIso();
  return putRecord(entity, {
    ...data,
    id: data.id || newId(),
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  });
}

export function updateRecord(
  entity: LocalEntity,
  id: string,
  patch: Record<string, any>,
) {
  const existing = findRecord(entity, id);
  if (!existing) throw new Error("Item not found.");
  return putRecord(entity, {
    ...existing,
    ...patch,
    id,
    createdAt: existing.createdAt,
    updatedAt: nowIso(),
    deletedAt: existing.deletedAt ?? null,
  });
}

export function softDeleteRecord(entity: LocalEntity, id: string) {
  const existing = findRecord(entity, id);
  if (!existing) return false;
  const timestamp = nowIso();
  putRecord(entity, {
    ...existing,
    updatedAt: timestamp,
    deletedAt: timestamp,
  });
  return true;
}

export function upsertServerRecord(entity: LocalEntity, record: Record<string, any>) {
  const existing = findRecord(entity, record.id, { includeDeleted: true });
  if (existing && existing.updatedAt > (record.updatedAt || "")) {
    if (existing.deletedAt) {
      putRecord(entity, existing, { dirty: false });
    } else {
      getDb().runSync(
        "UPDATE records SET dirty = 0 WHERE entity = ? AND id = ?",
        entity,
        existing.id,
      );
    }
    return;
  }
  putRecord(
    entity,
    {
      ...record,
      createdAt: record.createdAt || existing?.createdAt || nowIso(),
      updatedAt: record.updatedAt || nowIso(),
      deletedAt: record.deletedAt ?? null,
    },
    { dirty: false },
  );
}

export function exportLocalChanges() {
  const result: Record<string, LocalRecord[]> = {};
  for (const entity of SYNC_ENTITIES) {
    const active = listRecords(entity);
    const deleted = listDeletedRecords(entity);
    const records = [...active, ...deleted];
    if (records.length) result[entity] = records;
  }
  return result;
}

export function exportDirtyLocalChanges() {
  initLocalDb();
  const result: Record<string, LocalRecord[]> = {};
  for (const entity of SYNC_ENTITIES) {
    const rows = getDb().getAllSync<Row>(
      "SELECT * FROM records WHERE entity = ? AND dirty = 1 ORDER BY updated_at ASC",
      entity,
    );
    const records = rows.map(rowToRecord);
    if (records.length) result[entity] = records;
  }
  return result;
}

export function clearLocalRecords() {
  initLocalDb();
  getDb().runSync("DELETE FROM records");
}

export function markAllClean() {
  initLocalDb();
  getDb().runSync("UPDATE records SET dirty = 0");
}

export function dirtyCount() {
  initLocalDb();
  const row = getDb().getFirstSync<{ count: number }>(
    "SELECT COUNT(*) as count FROM records WHERE dirty = 1",
  );
  return row?.count ?? 0;
}

export const DEFAULT_GUEST_PROFILE = {
  id: "local-guest",
  name: "Guest",
  email: "Local profile",
  email_verified_at: null as string | null,
  profile_photo_path: null as string | null,
  profile_photo_url: null as string | null,
};

export function getGuestProfile() {
  initLocalDb();
  const stored = getMeta("guest_profile");
  if (!stored) return { ...DEFAULT_GUEST_PROFILE };
  try {
    return { ...DEFAULT_GUEST_PROFILE, ...JSON.parse(stored) };
  } catch {
    return { ...DEFAULT_GUEST_PROFILE };
  }
}

export function saveGuestProfile(profile: Record<string, any>) {
  const next = { ...getGuestProfile(), ...profile, id: "local-guest" };
  setMeta("guest_profile", JSON.stringify(next));
  return next;
}

const DEFAULT_CATEGORIES = [
  { name: "Home", type: "expense", icon: "home", color: "#F59E0B" },
  { name: "Groceries", type: "expense", icon: "shopping-cart", color: "#10B981" },
  { name: "Eating out", type: "expense", icon: "utensils", color: "#EC4899" },
  { name: "Transport", type: "expense", icon: "bus", color: "#06B6D4" },
  { name: "Fun", type: "expense", icon: "ticket", color: "#8B5CF6" },
  { name: "Health", type: "expense", icon: "heart-pulse", color: "#EF4444" },
  { name: "Bills", type: "expense", icon: "receipt", color: "#6366F1" },
  { name: "Other", type: "expense", icon: "more-horizontal", color: "#9CA3AF" },
  { name: "Salary", type: "income", icon: "briefcase", color: "#84CC16" },
  { name: "Freelance", type: "income", icon: "briefcase", color: "#10B981" },
  { name: "Gifts", type: "income", icon: "gift", color: "#EC4899" },
  { name: "Other", type: "income", icon: "more-horizontal", color: "#9CA3AF" },
];

function seedGuestData() {
  if (getMeta("guest_seeded") === "1") return;
  if (listRecords("finance_categories").length === 0) {
    for (const category of DEFAULT_CATEGORIES) {
      createRecord("finance_categories", category);
    }
  }
  if (listRecords("finance_accounts").length === 0) {
    createRecord("finance_accounts", {
      name: "Cash",
      type: "cash",
      startingBalance: 0,
      color: "#F59E0B",
      currency: "EUR",
      includeInTotal: true,
    });
  }
  setMeta("guest_seeded", "1");
}
