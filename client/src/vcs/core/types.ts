export type EntityType = string;

export type EntityData = Record<string, any>;

export interface EntityRow {
  id: string;
  type: EntityType;
  data: string;
  deleted: boolean;
  baseVersion: string | null;
  hash: string;
  updatedAt: number;
}

export interface Version {
  id: string;
  entityId: string;
  type: EntityType;
  parentId: string | null;
  parent2Id: string | null;
  commitId: string;
  data: string;
  deleted: boolean;
  schemaV: number;
}

export interface Commit {
  id: string;
  parentId: string | null;
  parent2Id: string | null;
  branch: string;
  message: string;
  authorId: string;
  deviceId: string;
  createdAt: number;
  partial: boolean;
}

export interface Ref {
  name: string;
  commitId: string | null;
  remoteCommitId: string | null;
}

export interface Store {
  tx<T>(fn: () => Promise<T>): Promise<T>;
  listEntities(includeDeleted?: boolean): Promise<EntityRow[]>;
  getEntity(id: string): Promise<EntityRow | null>;
  upsertEntity(row: EntityRow): Promise<void>;
  deleteEntity(id: string): Promise<void>;
  getVersion(id: string): Promise<Version | null>;
  insertVersion(version: Version): Promise<void>;
  listVersionsByEntity(entityId: string): Promise<Version[]>;
  listVersionsByCommitIds(commitIds: string[]): Promise<Version[]>;
  getCommit(id: string): Promise<Commit | null>;
  insertCommit(commit: Commit): Promise<void>;
  listCommits(): Promise<Commit[]>;
  getRef(name: string): Promise<Ref | null>;
  listRefs(): Promise<Ref[]>;
  setRef(ref: Ref): Promise<void>;
  deleteRef(name: string): Promise<void>;
  getBranchState(branch: string): Promise<Map<string, string>>;
  setBranchState(branch: string, entityId: string, versionId: string): Promise<void>;
  replaceBranchState(branch: string, state: Map<string, string>): Promise<void>;
  deleteBranchState(branch: string): Promise<void>;
  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string): Promise<void>;
}

export interface Change {
  entityId: string;
  type: EntityType;
  status: "A" | "M" | "D";
  title: string;
  updatedAt: number;
  currentVersionId: string | null;
  baseVersionId: string | null;
}

export interface MergeConflict {
  entityId: string;
  entityType: EntityType;
  title: string;
  kind: "edit" | "delete";
  field?: string;
  base: EntityData | null;
  mine: EntityData | null;
  theirs: EntityData | null;
  mineDeleted: boolean;
  theirsDeleted: boolean;
}

export interface MergeEntry {
  entityId: string;
  entityType: EntityType;
  title: string;
  mineVersionId: string | null;
  theirsVersionId: string | null;
  mineData: EntityData | null;
  theirsData: EntityData | null;
  mineDeleted: boolean;
  theirsDeleted: boolean;
  result: EntityData | null;
  resultDeleted: boolean;
  take: "mine" | "theirs" | "merged" | "unchanged";
  hasConflict: boolean;
  conflict: MergeConflict | null;
}

export interface MergePlan {
  source: string;
  entries: MergeEntry[];
  conflicts: MergeConflict[];
  changeCount: number;
}
