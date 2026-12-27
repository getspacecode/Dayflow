import type { SQLiteDatabase } from "expo-sqlite";
import { getDatabase } from "@/local/db";
import type { Commit, EntityRow, Ref, Store, Version } from "@/vcs/core/types";

type EntityDbRow = {
  id: string;
  type: string;
  data: string;
  deleted: number;
  base_version: string | null;
  hash: string;
  updated_at: number;
};

type VersionDbRow = {
  id: string;
  entity_id: string;
  type: string;
  parent_id: string | null;
  parent2_id: string | null;
  commit_id: string;
  data: string;
  deleted: number;
  schema_v: number;
};

type CommitDbRow = {
  id: string;
  parent_id: string | null;
  parent2_id: string | null;
  branch: string;
  message: string;
  author_id: string;
  device_id: string;
  created_at: number;
  partial: number;
};

let queue: Promise<unknown> = Promise.resolve();

function entityFromRow(row: EntityDbRow): EntityRow {
  return {
    id: row.id,
    type: row.type,
    data: row.data,
    deleted: Boolean(row.deleted),
    baseVersion: row.base_version,
    hash: row.hash,
    updatedAt: row.updated_at,
  };
}

function versionFromRow(row: VersionDbRow): Version {
  return {
    id: row.id,
    entityId: row.entity_id,
    type: row.type,
    parentId: row.parent_id,
    parent2Id: row.parent2_id,
    commitId: row.commit_id,
    data: row.data,
    deleted: Boolean(row.deleted),
    schemaV: row.schema_v,
  };
}

function commitFromRow(row: CommitDbRow): Commit {
  return {
    id: row.id,
    parentId: row.parent_id,
    parent2Id: row.parent2_id,
    branch: row.branch,
    message: row.message,
    authorId: row.author_id,
    deviceId: row.device_id,
    createdAt: row.created_at,
    partial: Boolean(row.partial),
  };
}

export class SQLiteStore implements Store {
  private db: SQLiteDatabase;

  constructor(db?: SQLiteDatabase) {
    this.db = db ?? getDatabase();
  }

  async tx<T>(fn: () => Promise<T>): Promise<T> {
    const previous = queue;
    let release!: () => void;
    queue = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous.catch(() => undefined);
    this.db.execSync("BEGIN IMMEDIATE");
    try {
      const result = await fn();
      this.db.execSync("COMMIT");
      return result;
    } catch (error) {
      try {
        this.db.execSync("ROLLBACK");
      } catch {
        // transaction already closed
      }
      throw error;
    } finally {
      release();
    }
  }

  async listEntities(includeDeleted = false): Promise<EntityRow[]> {
    const rows = this.db.getAllSync<EntityDbRow>(
      includeDeleted
        ? "SELECT * FROM entities ORDER BY updated_at DESC"
        : "SELECT * FROM entities WHERE deleted = 0 ORDER BY updated_at DESC",
    );
    return rows.map(entityFromRow);
  }

  async getEntity(id: string): Promise<EntityRow | null> {
    const row = this.db.getFirstSync<EntityDbRow>(
      "SELECT * FROM entities WHERE id = ?",
      id,
    );
    return row ? entityFromRow(row) : null;
  }

  async upsertEntity(row: EntityRow): Promise<void> {
    this.db.runSync(
      `INSERT INTO entities (id, type, data, deleted, base_version, hash, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         type = excluded.type,
         data = excluded.data,
         deleted = excluded.deleted,
         base_version = excluded.base_version,
         hash = excluded.hash,
         updated_at = excluded.updated_at`,
      row.id,
      row.type,
      row.data,
      row.deleted ? 1 : 0,
      row.baseVersion,
      row.hash,
      row.updatedAt,
    );
  }

  async deleteEntity(id: string): Promise<void> {
    this.db.runSync("DELETE FROM entities WHERE id = ?", id);
  }

  async getVersion(id: string): Promise<Version | null> {
    const row = this.db.getFirstSync<VersionDbRow>(
      "SELECT * FROM versions WHERE id = ?",
      id,
    );
    return row ? versionFromRow(row) : null;
  }

  async insertVersion(version: Version): Promise<void> {
    this.db.runSync(
      `INSERT OR IGNORE INTO versions
        (id, entity_id, type, parent_id, parent2_id, commit_id, data, deleted, schema_v)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      version.id,
      version.entityId,
      version.type,
      version.parentId,
      version.parent2Id,
      version.commitId,
      version.data,
      version.deleted ? 1 : 0,
      version.schemaV,
    );
  }

  async listVersionsByEntity(entityId: string): Promise<Version[]> {
    const rows = this.db.getAllSync<VersionDbRow>(
      "SELECT * FROM versions WHERE entity_id = ? ORDER BY id DESC",
      entityId,
    );
    return rows.map(versionFromRow);
  }

  async listVersionsByCommitIds(commitIds: string[]): Promise<Version[]> {
    if (!commitIds.length) return [];
    const rows = this.db.getAllSync<VersionDbRow>(
      `SELECT * FROM versions WHERE commit_id IN (${commitIds.map(() => "?").join(",")})
       ORDER BY id ASC`,
      ...commitIds,
    );
    return rows.map(versionFromRow);
  }

  async getCommit(id: string): Promise<Commit | null> {
    const row = this.db.getFirstSync<CommitDbRow>(
      "SELECT * FROM commits WHERE id = ?",
      id,
    );
    return row ? commitFromRow(row) : null;
  }

  async insertCommit(commit: Commit): Promise<void> {
    this.db.runSync(
      `INSERT OR IGNORE INTO commits
        (id, parent_id, parent2_id, branch, message, author_id, device_id, created_at, partial)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      commit.id,
      commit.parentId,
      commit.parent2Id,
      commit.branch,
      commit.message,
      commit.authorId,
      commit.deviceId,
      commit.createdAt,
      commit.partial ? 1 : 0,
    );
  }

  async listCommits(): Promise<Commit[]> {
    const rows = this.db.getAllSync<CommitDbRow>(
      "SELECT * FROM commits ORDER BY created_at ASC, id ASC",
    );
    return rows.map(commitFromRow);
  }

  async getRef(name: string): Promise<Ref | null> {
    const row = this.db.getFirstSync<{
      name: string;
      commit_id: string | null;
      remote_commit_id: string | null;
    }>("SELECT * FROM refs WHERE name = ?", name);
    return row
      ? {
          name: row.name,
          commitId: row.commit_id,
          remoteCommitId: row.remote_commit_id,
        }
      : null;
  }

  async listRefs(): Promise<Ref[]> {
    const rows = this.db.getAllSync<{
      name: string;
      commit_id: string | null;
      remote_commit_id: string | null;
    }>("SELECT * FROM refs ORDER BY name ASC");
    return rows.map((row) => ({
      name: row.name,
      commitId: row.commit_id,
      remoteCommitId: row.remote_commit_id,
    }));
  }

  async setRef(ref: Ref): Promise<void> {
    this.db.runSync(
      `INSERT INTO refs (name, commit_id, remote_commit_id)
       VALUES (?, ?, ?)
       ON CONFLICT(name) DO UPDATE SET
         commit_id = excluded.commit_id,
         remote_commit_id = excluded.remote_commit_id`,
      ref.name,
      ref.commitId,
      ref.remoteCommitId,
    );
  }

  async deleteRef(name: string): Promise<void> {
    this.db.runSync("DELETE FROM refs WHERE name = ?", name);
  }

  async getBranchState(branch: string): Promise<Map<string, string>> {
    const rows = this.db.getAllSync<{ entity_id: string; version_id: string }>(
      "SELECT entity_id, version_id FROM branch_state WHERE branch = ?",
      branch,
    );
    return new Map(rows.map((row) => [row.entity_id, row.version_id]));
  }

  async setBranchState(branch: string, entityId: string, versionId: string): Promise<void> {
    this.db.runSync(
      `INSERT OR REPLACE INTO branch_state (branch, entity_id, version_id)
       VALUES (?, ?, ?)`,
      branch,
      entityId,
      versionId,
    );
  }

  async replaceBranchState(branch: string, state: Map<string, string>): Promise<void> {
    this.db.runSync("DELETE FROM branch_state WHERE branch = ?", branch);
    for (const [entityId, versionId] of state) {
      this.db.runSync(
        "INSERT INTO branch_state (branch, entity_id, version_id) VALUES (?, ?, ?)",
        branch,
        entityId,
        versionId,
      );
    }
  }

  async deleteBranchState(branch: string): Promise<void> {
    this.db.runSync("DELETE FROM branch_state WHERE branch = ?", branch);
  }

  async getMeta(key: string): Promise<string | null> {
    const row = this.db.getFirstSync<{ value: string }>(
      "SELECT value FROM meta WHERE key = ?",
      key,
    );
    return row?.value ?? null;
  }

  async setMeta(key: string, value: string): Promise<void> {
    this.db.runSync(
      "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
      key,
      value,
    );
  }
}

let sharedStore: SQLiteStore | null = null;

export function getSQLiteStore() {
  if (!sharedStore) sharedStore = new SQLiteStore();
  return sharedStore;
}
