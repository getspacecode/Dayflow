import { openDatabaseSync, type SQLiteDatabase } from "expo-sqlite";
import { ulid } from "@/vcs/core/engine";
import { contentHash } from "@/vcs/core/entity";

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

export type LocalRecord = Record<string, any> & {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

type Row = {
  id: string;
  type: string;
  data: string;
  deleted: number;
  base_version: string | null;
  hash: string;
  updated_at: number;
};

type LegacyRow = {
  entity: string;
  id: string;
  data: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export const LOCAL_WORKSPACE_ID = "__local__";

export function normalizeWorkspaceKey(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  return trimmed || LOCAL_WORKSPACE_ID;
}

let database: SQLiteDatabase | null = null;
let initialized = false;

export function newId(): string {
  return ulid();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function getDatabase() {
  initLocalDb();
  return database!;
}

function openDb() {
  if (!database) database = openDatabaseSync("dayflow-local.db");
  return database;
}

function tableExists(db: SQLiteDatabase, name: string) {
  const row = db.getFirstSync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
    name,
  );
  return Boolean(row);
}

function columnExists(db: SQLiteDatabase, table: string, column: string) {
  const rows = db.getAllSync<{ name: string }>(`PRAGMA table_info("${table}")`);
  return rows.some((row) => row.name === column);
}

function readActiveWorkspaceKey(db: SQLiteDatabase) {
  const row = db.getFirstSync<{ value: string }>(
    "SELECT value FROM meta WHERE key = ?",
    "workspace_id",
  );
  return normalizeWorkspaceKey(row?.value);
}

export function getActiveWorkspaceKey() {
  initLocalDb();
  return readActiveWorkspaceKey(getDatabase());
}

function ensureScopedSchema(db: SQLiteDatabase) {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS workspace_meta (
      workspace_id TEXT NOT NULL,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      PRIMARY KEY (workspace_id, key)
    );
    CREATE TABLE IF NOT EXISTS entities (
      workspace_id TEXT NOT NULL,
      id TEXT NOT NULL,
      type TEXT NOT NULL,
      data TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0,
      base_version TEXT,
      hash TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (workspace_id, id)
    );
    CREATE INDEX IF NOT EXISTS idx_entities_ws_type_deleted ON entities (workspace_id, type, deleted);
    CREATE INDEX IF NOT EXISTS idx_entities_ws_updated ON entities (workspace_id, updated_at);
    CREATE TABLE IF NOT EXISTS versions (
      workspace_id TEXT NOT NULL,
      id TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      type TEXT NOT NULL,
      parent_id TEXT,
      parent2_id TEXT,
      commit_id TEXT NOT NULL,
      data TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0,
      schema_v INTEGER NOT NULL,
      PRIMARY KEY (workspace_id, id)
    );
    CREATE INDEX IF NOT EXISTS idx_versions_ws_entity ON versions (workspace_id, entity_id);
    CREATE INDEX IF NOT EXISTS idx_versions_ws_commit ON versions (workspace_id, commit_id);
    CREATE TABLE IF NOT EXISTS commits (
      workspace_id TEXT NOT NULL,
      id TEXT NOT NULL,
      parent_id TEXT,
      parent2_id TEXT,
      branch TEXT NOT NULL,
      message TEXT NOT NULL,
      author_id TEXT NOT NULL,
      device_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      partial INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (workspace_id, id)
    );
    CREATE INDEX IF NOT EXISTS idx_commits_ws_created ON commits (workspace_id, created_at);
    CREATE TABLE IF NOT EXISTS refs (
      workspace_id TEXT NOT NULL,
      name TEXT NOT NULL,
      commit_id TEXT,
      remote_commit_id TEXT,
      PRIMARY KEY (workspace_id, name)
    );
    CREATE TABLE IF NOT EXISTS branch_state (
      workspace_id TEXT NOT NULL,
      branch TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      version_id TEXT NOT NULL,
      PRIMARY KEY (workspace_id, branch, entity_id)
    );
  `);
}

function migrateWorkspaceTables(db: SQLiteDatabase) {
  const tables = ["entities", "versions", "commits", "refs", "branch_state"];
  const legacy = tables.filter(
    (table) => tableExists(db, table) && !columnExists(db, table, "workspace_id"),
  );
  if (!legacy.length) return;

  const activeWorkspace = readActiveWorkspaceKey(db);
  db.withTransactionSync(() => {
    for (const table of legacy) {
      db.execSync(`DROP TABLE IF EXISTS "${table}_legacy_v2"`);
      db.execSync(`ALTER TABLE "${table}" RENAME TO "${table}_legacy_v2"`);
    }
    ensureScopedSchema(db);
    if (legacy.includes("entities")) {
      db.runSync(
        `INSERT INTO entities (workspace_id, id, type, data, deleted, base_version, hash, updated_at)
         SELECT ?, id, type, data, deleted, base_version, hash, updated_at FROM entities_legacy_v2`,
        activeWorkspace,
      );
    }
    if (legacy.includes("versions")) {
      db.runSync(
        `INSERT INTO versions
          (workspace_id, id, entity_id, type, parent_id, parent2_id, commit_id, data, deleted, schema_v)
         SELECT ?, id, entity_id, type, parent_id, parent2_id, commit_id, data, deleted, schema_v
         FROM versions_legacy_v2`,
        activeWorkspace,
      );
    }
    if (legacy.includes("commits")) {
      db.runSync(
        `INSERT INTO commits
          (workspace_id, id, parent_id, parent2_id, branch, message, author_id, device_id, created_at, partial)
         SELECT ?, id, parent_id, parent2_id, branch, message, author_id, device_id, created_at, partial
         FROM commits_legacy_v2`,
        activeWorkspace,
      );
    }
    if (legacy.includes("refs")) {
      db.runSync(
        `INSERT INTO refs (workspace_id, name, commit_id, remote_commit_id)
         SELECT ?, name, commit_id, remote_commit_id FROM refs_legacy_v2`,
        activeWorkspace,
      );
    }
    if (legacy.includes("branch_state")) {
      db.runSync(
        `INSERT INTO branch_state (workspace_id, branch, entity_id, version_id)
         SELECT ?, branch, entity_id, version_id FROM branch_state_legacy_v2`,
        activeWorkspace,
      );
    }
    db.runSync(
      `INSERT OR IGNORE INTO workspace_meta (workspace_id, key, value)
       SELECT ?, key, value FROM meta WHERE key = 'current_branch'`,
      activeWorkspace,
    );
    db.runSync(
      `INSERT OR REPLACE INTO workspace_meta (workspace_id, key, value)
       VALUES (?, 'initialized', '1')`,
      activeWorkspace,
    );
    for (const table of legacy) {
      db.execSync(`DROP TABLE "${table}_legacy_v2"`);
    }
  });
}

function remapValue(value: any, map: Map<string, string>): any {
  if (typeof value === "string") return map.get(value) ?? value;
  if (Array.isArray(value)) return value.map((item) => remapValue(item, map));
  if (value && typeof value === "object") {
    const out: Record<string, any> = {};
    for (const [key, item] of Object.entries(value)) {
      out[key] = remapValue(item, map);
    }
    return out;
  }
  return value;
}

function migrateLegacyRecords(db: SQLiteDatabase) {
  if (!tableExists(db, "records")) return;
  const already = db.getFirstSync<{ value: string }>(
    "SELECT value FROM meta WHERE key = ?",
    "schema_v2_migrated",
  );
  if (already?.value === "1") return;

  const rows = db.getAllSync<LegacyRow>("SELECT * FROM records ORDER BY entity, created_at");
  const idMap = new Map<string, string>();
  for (const row of rows) {
    idMap.set(row.id, ulid());
  }

  const activeWorkspace = readActiveWorkspaceKey(db);
  db.withTransactionSync(() => {
    for (const row of rows) {
      const newIdValue = idMap.get(row.id)!;
      let parsed: Record<string, any> = {};
      try {
        parsed = JSON.parse(row.data) ?? {};
      } catch {
        parsed = {};
      }
      const remapped = remapValue(parsed, idMap) as Record<string, any>;
      const full = {
        ...remapped,
        id: newIdValue,
        createdAt: row.created_at || row.updated_at,
        updatedAt: row.updated_at || row.created_at,
        deletedAt: row.deleted_at ?? null,
      };
      const raw = JSON.stringify(full);
      db.runSync(
        `INSERT OR REPLACE INTO entities
          (workspace_id, id, type, data, deleted, base_version, hash, updated_at)
          VALUES (?, ?, ?, ?, ?, NULL, ?, ?)`,
        activeWorkspace,
        newIdValue,
        row.entity,
        raw,
        row.deleted_at ? 1 : 0,
        contentHash(full),
        Date.parse(full.updatedAt) || Date.now(),
      );
    }
    db.execSync("DROP TABLE records");
    db.runSync(
      "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
      "schema_v2_migrated",
      "1",
    );
  });
}

function workspaceInitialized(db: SQLiteDatabase, workspaceId: string) {
  return Boolean(
    db.getFirstSync<{ value: string }>(
      "SELECT value FROM workspace_meta WHERE workspace_id = ? AND key = 'initialized'",
      workspaceId,
    ),
  );
}

function initializeWorkspaceRecord(
  db: SQLiteDatabase,
  workspaceId: string,
  seedDefaults: boolean,
) {
  if (workspaceInitialized(db, workspaceId)) return;
  db.runSync(
    `INSERT OR IGNORE INTO refs (workspace_id, name, commit_id, remote_commit_id)
     VALUES (?, 'main', NULL, NULL)`,
    workspaceId,
  );
  db.runSync(
    `INSERT OR IGNORE INTO workspace_meta (workspace_id, key, value)
     VALUES (?, 'current_branch', 'main')`,
    workspaceId,
  );
  db.runSync(
    `INSERT OR REPLACE INTO workspace_meta (workspace_id, key, value)
     VALUES (?, 'initialized', '1')`,
    workspaceId,
  );
  if (seedDefaults) seedWorkspaceDefaults();
}

export function initializeActiveWorkspace(seedDefaults = false) {
  initLocalDb();
  const db = getDatabase();
  initializeWorkspaceRecord(db, readActiveWorkspaceKey(db), seedDefaults);
}

export function initLocalDb() {
  if (initialized) return;
  const db = openDb();
  db.execSync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  migrateWorkspaceTables(db);
  ensureScopedSchema(db);
  migrateLegacyRecords(db);
  db.runSync(
    "INSERT OR IGNORE INTO meta (key, value) VALUES ('device_id', ?)",
    ulid(),
  );
  initialized = true;
  const activeWorkspace = readActiveWorkspaceKey(db);
  initializeWorkspaceRecord(db, activeWorkspace, true);
}

function parseRow(row: Row): LocalRecord {
  let data: Record<string, any> = {};
  try {
    data = JSON.parse(row.data) ?? {};
  } catch {
    data = {};
  }
  return {
    ...data,
    id: row.id,
    createdAt: data.createdAt || new Date(row.updated_at).toISOString(),
    updatedAt: data.updatedAt || new Date(row.updated_at).toISOString(),
    deletedAt: data.deletedAt ?? null,
  };
}

export function getMeta(key: string): string | null {
  initLocalDb();
  const row = getDatabase().getFirstSync<{ value: string }>(
    "SELECT value FROM meta WHERE key = ?",
    key,
  );
  return row?.value ?? null;
}

export function setMeta(key: string, value: string) {
  initLocalDb();
  getDatabase().runSync(
    "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
    key,
    value,
  );
}

export function listRecords(entity: LocalEntity): LocalRecord[] {
  initLocalDb();
  const rows = getDatabase().getAllSync<Row>(
    "SELECT * FROM entities WHERE workspace_id = ? AND type = ? AND deleted = 0 ORDER BY updated_at DESC",
    getActiveWorkspaceKey(),
    entity,
  );
  return rows.map(parseRow);
}

export function listDeletedRecords(entity: LocalEntity): LocalRecord[] {
  initLocalDb();
  const rows = getDatabase().getAllSync<Row>(
    "SELECT * FROM entities WHERE workspace_id = ? AND type = ? AND deleted = 1 ORDER BY updated_at DESC",
    getActiveWorkspaceKey(),
    entity,
  );
  return rows.map(parseRow);
}

export function findRecord(
  entity: LocalEntity,
  id: string,
  options: { includeDeleted?: boolean } = {},
): LocalRecord | null {
  if (!id) return null;
  initLocalDb();
  const row = getDatabase().getFirstSync<Row>(
    "SELECT * FROM entities WHERE workspace_id = ? AND type = ? AND id = ?",
    getActiveWorkspaceKey(),
    entity,
    id,
  );
  if (!row) return null;
  const record = parseRow(row);
  if (!options.includeDeleted && row.deleted) return null;
  return record;
}

export function putRecord(
  entity: LocalEntity,
  record: Record<string, any>,
  options: { baseVersion?: string | null } = {},
) {
  initLocalDb();
  const db = getDatabase();
  const workspaceId = getActiveWorkspaceKey();
  const timestamp = nowIso();
  const id = record.id || newId();
  const existing = db.getFirstSync<Row>(
    "SELECT * FROM entities WHERE workspace_id = ? AND id = ?",
    workspaceId,
    id,
  );
  let existingCreatedAt: string | undefined;
  try {
    existingCreatedAt = existing ? JSON.parse(existing.data).createdAt : undefined;
  } catch {
    existingCreatedAt = undefined;
  }
  const createdAt = record.createdAt || existingCreatedAt || timestamp;
  const updatedAt = record.updatedAt || timestamp;
  const deletedAt = record.deletedAt ?? null;
  const full: LocalRecord = {
    ...record,
    id,
    createdAt,
    updatedAt,
    deletedAt,
  };
  const raw = JSON.stringify(full);
  const baseVersion =
    options.baseVersion !== undefined
      ? options.baseVersion
      : existing?.base_version ?? null;
  db.runSync(
    `INSERT INTO entities (workspace_id, id, type, data, deleted, base_version, hash, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(workspace_id, id) DO UPDATE SET
        type = excluded.type,
        data = excluded.data,
        deleted = excluded.deleted,
        base_version = excluded.base_version,
        hash = excluded.hash,
        updated_at = excluded.updated_at`,
    workspaceId,
    id,
    entity,
    raw,
    deletedAt ? 1 : 0,
    baseVersion,
    contentHash(full),
    Date.parse(updatedAt) || Date.now(),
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

function seedWorkspaceDefaults() {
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
}
