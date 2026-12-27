import {
  contentHash,
  entityTitle,
  getEntityDef,
  isVersionedType,
  jsonEqual,
  mergeEntityData,
  parseData,
} from "./entity";
import type {
  Change,
  Commit,
  EntityData,
  EntityRow,
  MergeConflict,
  MergeEntry,
  MergePlan,
  Store,
  Version,
} from "./types";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let lastUlidTime = 0;
let lastUlidRandom: number[] = [];

function randomBytes(length: number) {
  const bytes: number[] = [];
  for (let index = 0; index < length; index++) bytes.push(Math.floor(Math.random() * 256));
  return bytes;
}

export function ulid() {
  const now = Date.now();
  if (now === lastUlidTime) {
    let carry = lastUlidRandom.length ? lastUlidRandom[lastUlidRandom.length - 1] + 1 : 0;
    for (let index = lastUlidRandom.length - 1; index >= 0; index--) {
      if (carry <= 255) {
        lastUlidRandom[index] = carry;
        carry = 0;
        break;
      }
      lastUlidRandom[index] = 0;
      carry = 1;
    }
    if (carry === 1) lastUlidRandom = randomBytes(10);
  } else {
    lastUlidTime = now;
    lastUlidRandom = randomBytes(10);
  }
  let time = now;
  const timeChars: string[] = [];
  for (let index = 0; index < 10; index++) {
    timeChars.unshift(ALPHABET[time % 32]);
    time = Math.floor(time / 32);
  }
  const randomChars: string[] = [];
  for (let index = 0; index < 16; index++) {
    const byteIndex = Math.floor(index / 1.6);
    randomChars.push(ALPHABET[(lastUlidRandom[byteIndex] + index * 7) % 32]);
  }
  return timeChars.join("") + randomChars.join("");
}

export function nowMs() {
  return Date.now();
}

export async function getCurrentBranch(store: Store) {
  return (await store.getMeta("current_branch")) ?? "main";
}

export async function getDeviceId(store: Store) {
  let id = await store.getMeta("device_id");
  if (!id) {
    id = ulid();
    await store.setMeta("device_id", id);
  }
  return id;
}

export function rowFromData(
  id: string,
  type: string,
  data: EntityData,
  deleted: boolean,
  baseVersion: string | null,
): EntityRow {
  const full = { ...data, id };
  return {
    id,
    type,
    data: JSON.stringify(full),
    deleted,
    baseVersion,
    hash: contentHash(full),
    updatedAt: updatedAtMs(full),
  };
}

export function updatedAtMs(data: EntityData) {
  if (typeof data.updatedAt === "number") return data.updatedAt;
  if (typeof data.updatedAt === "string") {
    const parsed = Date.parse(data.updatedAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

export function normalizeData(data: EntityData) {
  const copy = { ...data };
  if (!copy.id) copy.id = ulid();
  if (!copy.createdAt) copy.createdAt = new Date().toISOString();
  if (!copy.updatedAt) copy.updatedAt = copy.createdAt;
  if (copy.deletedAt === undefined) copy.deletedAt = null;
  return copy;
}

export async function status(store: Store, branch?: string): Promise<Change[]> {
  const currentBranch = branch ?? (await getCurrentBranch(store));
  const branchState = await store.getBranchState(currentBranch);
  const rows = await store.listEntities(true);
  const changes: Change[] = [];
  for (const row of rows) {
    if (!isVersionedType(row.type)) continue;
    const baseVersionId = branchState.get(row.id) ?? null;
    const baseVersion = baseVersionId ? await store.getVersion(baseVersionId) : null;
    const baseData = parseData(baseVersion?.data);
    const currentData = parseData(row.data) ?? {};
    const baseDeleted = baseVersion?.deleted ?? false;
    if (!baseVersion) {
      if (row.deleted) continue;
      changes.push({
        entityId: row.id,
        type: row.type,
        status: "A",
        title: entityTitle(row.type, currentData),
        updatedAt: row.updatedAt,
        currentVersionId: null,
        baseVersionId: null,
      });
      continue;
    }
    if (row.deleted && !baseDeleted) {
      changes.push({
        entityId: row.id,
        type: row.type,
        status: "D",
        title: entityTitle(row.type, currentData),
        updatedAt: row.updatedAt,
        currentVersionId: baseVersionId,
        baseVersionId,
      });
      continue;
    }
    if (!row.deleted && baseDeleted) {
      changes.push({
        entityId: row.id,
        type: row.type,
        status: "M",
        title: entityTitle(row.type, currentData),
        updatedAt: row.updatedAt,
        currentVersionId: null,
        baseVersionId,
      });
      continue;
    }
    if (row.deleted && baseDeleted) continue;
    const changed =
      row.hash !== contentHash(baseData ?? {}) ||
      baseVersion?.data !== JSON.stringify({ ...currentData, id: row.id });
    if (changed) {
      changes.push({
        entityId: row.id,
        type: row.type,
        status: "M",
        title: entityTitle(row.type, currentData),
        updatedAt: row.updatedAt,
        currentVersionId: null,
        baseVersionId,
      });
    }
  }
  return changes.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function commitChanges(
  store: Store,
  options: {
    message: string;
    entityIds: string[];
    authorId: string;
    deviceId?: string;
    branch?: string;
  },
): Promise<{ commit: Commit; versions: Version[] }> {
  const branch = options.branch ?? (await getCurrentBranch(store));
  const deviceId = options.deviceId ?? (await getDeviceId(store));
  return store.tx(async () => {
    const head = (await store.getRef(branch))?.commitId ?? null;
    const c: Commit = {
      id: ulid(),
      parentId: head,
      parent2Id: null,
      branch,
      message: options.message.trim() || "Changes",
      authorId: options.authorId,
      deviceId,
      createdAt: Date.now(),
      partial: false,
    };
    const state = await store.getBranchState(branch);
    const versions: Version[] = [];
    const ids = Array.from(new Set(options.entityIds));
    for (const id of ids) {
      const row = await store.getEntity(id);
      if (!row) continue;
      const def = getEntityDef(row.type);
      if (!def) continue;
      const prevId = state.get(id) ?? null;
      const prev = prevId ? await store.getVersion(prevId) : null;
      if (
        prev &&
        prev.deleted === row.deleted &&
        jsonEqual(parseData(prev.data), parseData(row.data))
      ) {
        continue;
      }
      const version: Version = {
        id: ulid(),
        entityId: id,
        type: row.type,
        parentId: prevId,
        parent2Id: null,
        commitId: c.id,
        data: row.data,
        deleted: row.deleted,
        schemaV: def.schemaVersion,
      };
      await store.insertVersion(version);
      await store.setBranchState(branch, id, version.id);
      await store.upsertEntity({ ...row, baseVersion: version.id });
      versions.push(version);
    }
    if (!versions.length) throw new Error("Nothing to commit.");
    await store.insertCommit(c);
    await store.setRef({
      name: branch,
      commitId: c.id,
      remoteCommitId: (await store.getRef(branch))?.remoteCommitId ?? null,
    });
    return { commit: c, versions };
  });
}

export async function listBranches(store: Store) {
  return store.listRefs();
}

export async function createBranch(store: Store, name: string) {
  const clean = name.trim().replace(/\s+/g, "-");
  if (!clean) throw new Error("Branch name is required.");
  if (await store.getRef(clean)) throw new Error("A branch with that name already exists.");
  return store.tx(async () => {
    const current = await getCurrentBranch(store);
    const head = (await store.getRef(current))?.commitId ?? null;
    await store.setRef({ name: clean, commitId: head, remoteCommitId: null });
    await store.replaceBranchState(clean, await store.getBranchState(current));
    await store.setMeta("current_branch", clean);
    return clean;
  });
}

export async function switchBranch(store: Store, name: string) {
  if (!(await store.getRef(name))) throw new Error("Branch not found.");
  const current = await getCurrentBranch(store);
  if (current === name) return;
  const changes = await status(store, current);
  if (changes.length) throw new Error("Commit or discard your changes before switching branches.");
  await store.tx(async () => {
    const targetState = await store.getBranchState(name);
    const currentState = await store.getBranchState(current);
    for (const entityId of currentState.keys()) {
      if (!targetState.has(entityId)) await store.deleteEntity(entityId);
    }
    for (const [entityId, versionId] of targetState) {
      const version = await store.getVersion(versionId);
      if (!version) continue;
      const data = parseData(version.data) ?? { id: entityId };
      await store.upsertEntity(
        rowFromData(entityId, version.type, data, version.deleted, versionId),
      );
    }
    await store.setMeta("current_branch", name);
  });
}

export async function deleteBranch(store: Store, name: string) {
  const current = await getCurrentBranch(store);
  if (name === current) throw new Error("You cannot delete the current branch.");
  if (!(await store.getRef(name))) throw new Error("Branch not found.");
  await store.deleteRef(name);
  await store.deleteBranchState(name);
}

export async function versionAncestors(store: Store, versionId: string | null) {
  const ids: string[] = [];
  const seen = new Set<string>();
  const stack = versionId ? [versionId] : [];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    const version = await store.getVersion(id);
    if (version?.parentId) stack.push(version.parentId);
    if (version?.parent2Id) stack.push(version.parent2Id);
  }
  return new Set(ids);
}

export async function findBaseVersion(store: Store, mineId: string | null, theirsId: string | null) {
  if (!mineId || !theirsId) return null;
  const mineAncestors = await versionAncestors(store, mineId);
  let cursor: Version | null = theirsId ? await store.getVersion(theirsId) : null;
  const seen = new Set<string>();
  while (cursor) {
    if (seen.has(cursor.id)) break;
    seen.add(cursor.id);
    if (mineAncestors.has(cursor.id)) return cursor;
    if (cursor.parent2Id && mineAncestors.has(cursor.parent2Id)) {
      return store.getVersion(cursor.parent2Id);
    }
    cursor = cursor.parentId ? await store.getVersion(cursor.parentId) : null;
  }
  return null;
}

export async function planMergeStates(
  store: Store,
  mineState: Map<string, string>,
  theirsState: Map<string, string>,
  source = "remote",
): Promise<MergePlan> {
  const ids = new Set([...mineState.keys(), ...theirsState.keys()]);
  const entries: MergeEntry[] = [];
  const conflicts: MergeConflict[] = [];
  for (const entityId of ids) {
    const mineId = mineState.get(entityId) ?? null;
    const theirsId = theirsState.get(entityId) ?? null;
    if (mineId === theirsId) continue;
    const mineVersion = mineId ? await store.getVersion(mineId) : null;
    const theirsVersion = theirsId ? await store.getVersion(theirsId) : null;
    const baseVersion = await findBaseVersion(store, mineId, theirsId);
    const mineData = parseData(mineVersion?.data);
    const theirsData = parseData(theirsVersion?.data);
    const baseData = parseData(baseVersion?.data);
    const type = await resolveEntityType(store, entityId, [mineVersion, theirsVersion, baseVersion]);
    const def = getEntityDef(type);
    if (!mineVersion && theirsVersion) {
      entries.push({
        entityId,
        entityType: type,
        title: entityTitle(type, theirsData),
        mineVersionId: mineId,
        theirsVersionId: theirsId,
        mineData: null,
        theirsData,
        mineDeleted: false,
        theirsDeleted: theirsVersion.deleted,
        result: theirsData,
        resultDeleted: theirsVersion.deleted,
        take: "theirs",
        hasConflict: false,
        conflict: null,
      });
      continue;
    }
    if (mineVersion && !theirsVersion) {
      entries.push({
        entityId,
        entityType: type,
        title: entityTitle(type, mineData),
        mineVersionId: mineId,
        theirsVersionId: theirsId,
        mineData,
        theirsData: null,
        mineDeleted: mineVersion.deleted,
        theirsDeleted: false,
        result: mineData,
        resultDeleted: mineVersion.deleted,
        take: "mine",
        hasConflict: false,
        conflict: null,
      });
      continue;
    }
    if (!mineVersion || !theirsVersion) continue;
    if (mineId === baseVersion?.id) {
      entries.push({
        entityId,
        entityType: type,
        title: entityTitle(type, theirsData),
        mineVersionId: mineId,
        theirsVersionId: theirsId,
        mineData,
        theirsData,
        mineDeleted: mineVersion.deleted,
        theirsDeleted: theirsVersion.deleted,
        result: theirsData,
        resultDeleted: theirsVersion.deleted,
        take: "theirs",
        hasConflict: false,
        conflict: null,
      });
      continue;
    }
    if (theirsId === baseVersion?.id) {
      entries.push({
        entityId,
        entityType: type,
        title: entityTitle(type, mineData),
        mineVersionId: mineId,
        theirsVersionId: theirsId,
        mineData,
        theirsData,
        mineDeleted: mineVersion.deleted,
        theirsDeleted: theirsVersion.deleted,
        result: mineData,
        resultDeleted: mineVersion.deleted,
        take: "mine",
        hasConflict: false,
        conflict: null,
      });
      continue;
    }
    if (mineVersion.deleted && theirsVersion.deleted) continue;
    if (mineVersion.deleted !== theirsVersion.deleted) {
      const deletedSide = mineVersion.deleted ? "mine" : "theirs";
      const editedSide = deletedSide === "mine" ? theirsData : mineData;
      const deletedData = deletedSide === "mine" ? mineData : theirsData;
      const baseDeleted = baseVersion?.deleted ?? false;
      const editedSideChanged = !jsonEqual(editedSide, baseData);
      if (!editedSideChanged) {
        entries.push({
          entityId,
          entityType: type,
          title: entityTitle(type, editedSide),
          mineVersionId: mineId,
          theirsVersionId: theirsId,
          mineData,
          theirsData,
          mineDeleted: mineVersion.deleted,
          theirsDeleted: theirsVersion.deleted,
          result: deletedSide === "mine" ? mineData : theirsData,
          resultDeleted: true,
          take: deletedSide === "mine" ? "mine" : "theirs",
          hasConflict: false,
          conflict: null,
        });
        continue;
      }
      if (baseDeleted) {
        entries.push({
          entityId,
          entityType: type,
          title: entityTitle(type, editedSide),
          mineVersionId: mineId,
          theirsVersionId: theirsId,
          mineData,
          theirsData,
          mineDeleted: mineVersion.deleted,
          theirsDeleted: theirsVersion.deleted,
          result: editedSide === mineData ? mineData : theirsData,
          resultDeleted: false,
          take: editedSide === mineData ? "mine" : "theirs",
          hasConflict: false,
          conflict: null,
        });
        continue;
      }
      const conflict: MergeConflict = {
        entityId,
        entityType: type,
        title: entityTitle(type, editedSide),
        kind: "delete",
        base: baseData,
        mine: deletedData,
        theirs: editedSide,
        mineDeleted: mineVersion.deleted,
        theirsDeleted: theirsVersion.deleted,
      };
      conflicts.push(conflict);
      entries.push({
        entityId,
        entityType: type,
        title: entityTitle(type, editedSide),
        mineVersionId: mineId,
        theirsVersionId: theirsId,
        mineData,
        theirsData,
        mineDeleted: mineVersion.deleted,
        theirsDeleted: theirsVersion.deleted,
        result: null,
        resultDeleted: false,
        take: "merged",
        hasConflict: true,
        conflict,
      });
      continue;
    }
    if (!def) continue;
    const mineSafe = mineData ?? { id: entityId };
    const theirsSafe = theirsData ?? { id: entityId };
    const merged = mergeEntityData(def, baseVersion ? baseData : null, mineSafe, theirsSafe, entityId);
    if (merged.conflicts.length) {
      conflicts.push(merged.conflict!);
      entries.push({
        entityId,
        entityType: type,
        title: entityTitle(type, mineSafe),
        mineVersionId: mineId,
        theirsVersionId: theirsId,
        mineData: mineSafe,
        theirsData: theirsSafe,
        mineDeleted: false,
        theirsDeleted: false,
        result: null,
        resultDeleted: false,
        take: "merged",
        hasConflict: true,
        conflict: merged.conflict!,
      });
      continue;
    }
    const result = { ...mineSafe, ...merged.data, id: entityId };
    entries.push({
      entityId,
      entityType: type,
      title: entityTitle(type, result),
      mineVersionId: mineId,
      theirsVersionId: theirsId,
      mineData: mineSafe,
      theirsData: theirsSafe,
      mineDeleted: false,
      theirsDeleted: false,
      result,
      resultDeleted: false,
      take: jsonEqual(result, theirsSafe) ? "theirs" : jsonEqual(result, mineSafe) ? "mine" : "merged",
      hasConflict: false,
      conflict: null,
    });
  }
  const changeCount = entries.filter((entry) => entry.take !== "mine" || entry.hasConflict).length;
  return { source, entries, conflicts, changeCount };
}

async function resolveEntityType(store: Store, entityId: string, versions: (Version | null)[]) {
  const row = await store.getEntity(entityId);
  if (row && isVersionedType(row.type)) return row.type;
  for (const version of versions) {
    if (version?.type && isVersionedType(version.type)) return version.type;
  }
  return row?.type ?? "tasks";
}

export interface MergeResolution {
  strategy?: "mine" | "theirs";
  data?: EntityData;
  deleted?: boolean;
}

export async function completeMerge(
  store: Store,
  options: {
    branch: string;
    mineState: Map<string, string>;
    theirsState: Map<string, string>;
    mineHead: string | null;
    theirsHead: string | null;
    source?: string;
    resolutions?: Record<string, MergeResolution>;
    message?: string;
    authorId: string;
    deviceId?: string;
    updateRemote?: boolean;
  },
) {
  const plan = await planMergeStates(
    store,
    options.mineState,
    options.theirsState,
    options.source ?? "branch",
  );
  const deviceId = options.deviceId ?? (await getDeviceId(store));
  return store.tx(async () => {
    const mergeCommit: Commit = {
      id: ulid(),
      parentId: options.mineHead,
      parent2Id: options.theirsHead,
      branch: options.branch,
      message: options.message ?? `Merge ${options.source ?? "branch"}`,
      authorId: options.authorId,
      deviceId,
      createdAt: Date.now(),
      partial: false,
    };
    const nextState = new Map(options.mineState);
    for (const entry of plan.entries) {
      if (entry.hasConflict && !options.resolutions?.[entry.entityId]) {
        throw new Error(`Resolve conflicts for ${entry.title} before merging.`);
      }
      let data: EntityData | null = entry.result;
      let deleted = entry.resultDeleted;
      const resolution = options.resolutions?.[entry.entityId];
      if (entry.hasConflict && resolution) {
        if (resolution.data) {
          data = { ...resolution.data, id: entry.entityId };
          deleted = Boolean(resolution.deleted);
        } else if (resolution.strategy === "mine") {
          data = entry.mineData;
          deleted = entry.mineDeleted;
        } else if (resolution.strategy === "theirs") {
          data = entry.theirsData;
          deleted = entry.theirsDeleted;
        } else if (resolution.deleted !== undefined) {
          data = (entry.mineDeleted ? entry.theirsData : entry.mineData) ?? entry.mineData ?? entry.theirsData;
          deleted = resolution.deleted;
        }
      }
      if (entry.take === "mine" && !entry.hasConflict) continue;
      if (entry.take === "theirs" && !entry.hasConflict && entry.theirsVersionId) {
        nextState.set(entry.entityId, entry.theirsVersionId);
        continue;
      }
      if (!data) {
        nextState.delete(entry.entityId);
        continue;
      }
      const def = getEntityDef(entry.entityType);
      const version: Version = {
        id: ulid(),
        entityId: entry.entityId,
        type: entry.entityType,
        parentId: entry.mineVersionId,
        parent2Id: entry.theirsVersionId,
        commitId: mergeCommit.id,
        data: JSON.stringify(data),
        deleted,
        schemaV: def?.schemaVersion ?? 1,
      };
      await store.insertVersion(version);
      nextState.set(entry.entityId, version.id);
    }
    await store.insertCommit(mergeCommit);
    await store.replaceBranchState(options.branch, nextState);
    await writeStateToWorkingTree(store, nextState);
    const ref = await store.getRef(options.branch);
    await store.setRef({
      name: options.branch,
      commitId: mergeCommit.id,
      remoteCommitId: options.updateRemote
        ? options.theirsHead
        : ref?.remoteCommitId ?? null,
    });
    return mergeCommit;
  });
}

export async function writeStateToWorkingTree(store: Store, state: Map<string, string>) {
  for (const [entityId, versionId] of state) {
    const version = await store.getVersion(versionId);
    if (!version) continue;
    const current = await store.getEntity(entityId);
    const data = parseData(version.data) ?? { id: entityId };
    const type = current && isVersionedType(current.type)
      ? current.type
      : await resolveEntityType(store, entityId, [version]);
    await store.upsertEntity(rowFromData(entityId, type, data, version.deleted, versionId));
  }
}

export async function restoreVersion(store: Store, versionId: string) {
  const version = await store.getVersion(versionId);
  if (!version) throw new Error("Version not found.");
  const current = await store.getEntity(version.entityId);
  const data = parseData(version.data) ?? { id: version.entityId };
  const restored = {
    ...data,
    id: version.entityId,
    updatedAt: new Date().toISOString(),
    deletedAt: null,
  };
  const type = current && isVersionedType(current.type)
    ? current.type
    : await resolveEntityType(store, version.entityId, [version]);
  await store.upsertEntity(
    rowFromData(version.entityId, type, restored, false, current?.baseVersion ?? null),
  );
  return restored;
}

export async function discardChanges(store: Store, entityIds: string[], branch?: string) {
  const currentBranch = branch ?? (await getCurrentBranch(store));
  const state = await store.getBranchState(currentBranch);
  for (const entityId of entityIds) {
    const versionId = state.get(entityId);
    if (!versionId) {
      await store.deleteEntity(entityId);
      continue;
    }
    const version = await store.getVersion(versionId);
    if (!version) continue;
    const data = parseData(version.data) ?? { id: entityId };
    const current = await store.getEntity(entityId);
    const type = current && isVersionedType(current.type)
      ? current.type
      : await resolveEntityType(store, entityId, [version]);
    await store.upsertEntity(rowFromData(entityId, type, data, version.deleted, versionId));
  }
}

export async function historyForBranch(store: Store, branch?: string) {
  const currentBranch = branch ?? (await getCurrentBranch(store));
  const ref = await store.getRef(currentBranch);
  const commits: Commit[] = [];
  const seen = new Set<string>();
  const stack = ref?.commitId ? [ref.commitId] : [];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const commit = await store.getCommit(id);
    if (!commit) continue;
    commits.push(commit);
    if (commit.parentId) stack.push(commit.parentId);
    if (commit.parent2Id) stack.push(commit.parent2Id);
  }
  return commits.sort((a, b) => b.createdAt - a.createdAt);
}

export async function versionsInCommit(store: Store, commitId: string) {
  return store.listVersionsByCommitIds([commitId]);
}

export async function itemHistory(store: Store, entityId: string) {
  const versions = await store.listVersionsByEntity(entityId);
  return versions.sort((a, b) => {
    const aCommit = a.commitId;
    const bCommit = b.commitId;
    return bCommit.localeCompare(aCommit);
  });
}

export async function commitAncestors(store: Store, commitId: string | null) {
  const seen = new Set<string>();
  const stack = commitId ? [commitId] : [];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const commit = await store.getCommit(id);
    if (!commit) continue;
    if (commit.parentId) stack.push(commit.parentId);
    if (commit.parent2Id) stack.push(commit.parent2Id);
  }
  return seen;
}

export async function planPush(store: Store, branch?: string) {
  const currentBranch = branch ?? (await getCurrentBranch(store));
  const ref = await store.getRef(currentBranch);
  const localHead = ref?.commitId ?? null;
  const remoteHead = ref?.remoteCommitId ?? null;
  if (!localHead) return { commits: [] as Commit[], versions: [] as Version[] };
  if (localHead === remoteHead) return { commits: [] as Commit[], versions: [] as Version[] };
  const remoteKnown = await commitAncestors(store, remoteHead);
  const reachable: Commit[] = [];
  const stack = [localHead];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id) || remoteKnown.has(id)) continue;
    seen.add(id);
    const commit = await store.getCommit(id);
    if (!commit) continue;
    reachable.push(commit);
    if (commit.parentId) stack.push(commit.parentId);
    if (commit.parent2Id) stack.push(commit.parent2Id);
  }
  reachable.sort((a, b) => a.id.localeCompare(b.id));
  const commitIds = new Set(reachable.map((commit) => commit.id));
  const allVersions: Version[] = [];
  for (const version of await store.listVersionsByCommitIds([...commitIds])) {
    allVersions.push(version);
  }
  return { commits: reachable, versions: allVersions };
}

export async function incomingCommits(store: Store, remoteHead: string | null, localHead: string | null) {
  const localKnown = await commitAncestors(store, localHead);
  const result: Commit[] = [];
  const stack = remoteHead ? [remoteHead] : [];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id) || localKnown.has(id)) continue;
    seen.add(id);
    const commit = await store.getCommit(id);
    if (!commit) continue;
    result.push(commit);
    if (commit.parentId) stack.push(commit.parentId);
    if (commit.parent2Id) stack.push(commit.parent2Id);
  }
  return result.sort((a, b) => a.id.localeCompare(b.id));
}

export async function countAheadBehind(store: Store, branch?: string) {
  const currentBranch = branch ?? (await getCurrentBranch(store));
  const ref = await store.getRef(currentBranch);
  const local = await commitAncestors(store, ref?.commitId ?? null);
  const remote = await commitAncestors(store, ref?.remoteCommitId ?? null);
  let ahead = 0;
  for (const id of local) if (!remote.has(id)) ahead++;
  let behind = 0;
  for (const id of remote) if (!local.has(id)) behind++;
  return { ahead, behind };
}
