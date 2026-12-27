import * as Device from "expo-device";
import "@/vcs/entities";
import { clearSession, getToken, saveSession } from "@/api/auth";
import { getGuestProfile, initializeActiveWorkspace } from "@/local/db";
import {
  acceptCloudInvite,
  cloudDeleteAccount,
  cloudLogin,
  cloudLogout,
  cloudMe,
  cloudPull,
  cloudPush,
  cloudRegister,
  createCloudWorkspace,
  deleteCloudWorkspace,
  fetchCloudDevices,
  fetchWorkspaces,
  getStoredCloudUser,
  inviteCloudMember,
  registerCloudDevice,
  removeCloudMember,
  renameCloudWorkspace,
  storeCloudUser,
  updateCloudMemberRole,
  type CloudDevice,
  type CloudUser,
  type CloudWorkspace,
} from "@/vcs/adapters/cloud";
import { getSQLiteStore } from "@/vcs/adapters/sqliteStore";
import {
  commitAncestors,
  commitChanges,
  completeMerge,
  createBranch,
  deleteBranch,
  discardChanges,
  getCurrentBranch,
  getDeviceId,
  historyForBranch,
  itemHistory,
  planMergeStates,
  planPush,
  restoreVersion,
  status,
  switchBranch,
  versionsInCommit,
  writeStateToWorkingTree,
  countAheadBehind,
  type MergeResolution,
} from "@/vcs/core/engine";
import { parseData } from "@/vcs/core/entity";
import type {
  Change,
  Commit,
  EntityData,
  EntityRow,
  MergePlan,
  Store,
  Version,
} from "@/vcs/core/types";

export const store: Store = getSQLiteStore();

interface PendingMerge {
  kind: "local" | "cloud";
  branch: string;
  source: string;
  mineState: Map<string, string>;
  theirsState: Map<string, string>;
  mineHead: string | null;
  theirsHead: string | null;
  plan: MergePlan;
}

let pendingMerge: PendingMerge | null = null;

export interface CloudSessionState {
  user: CloudUser | null;
  signedIn: boolean;
}

export function deviceLabel() {
  const name = [Device.deviceName, Device.modelName].filter(Boolean).join(" · ");
  return name || "Dayflow device";
}

export async function getCloudSession(): Promise<CloudSessionState> {
  const [token, user] = await Promise.all([getToken(), getStoredCloudUser()]);
  return { user, signedIn: Boolean(token && user) };
}

async function rememberCloudSession(token: string, user: CloudUser) {
  await saveSession(token);
  await storeCloudUser(user);
  try {
    await registerCloudDevice(await getDeviceId(store), deviceLabel());
  } catch {
    // account still works if device registration is offline later
  }
}

export async function signInCloud(email: string, password: string) {
  const payload = await cloudLogin(email.trim(), password);
  await rememberCloudSession(payload.token, payload.user);
  return payload.user;
}

export async function registerCloud(
  name: string,
  email: string,
  password: string,
  passwordConfirmation: string,
) {
  const payload = await cloudRegister(
    name.trim(),
    email.trim(),
    password,
    passwordConfirmation,
  );
  await rememberCloudSession(payload.token, payload.user);
  return payload.user;
}

export async function refreshCloudSession() {
  const token = await getToken();
  if (!token) return null;
  try {
    const user = await cloudMe();
    await storeCloudUser(user);
    return user;
  } catch (error) {
    if (error instanceof Error && /unauthenticated/i.test(error.message)) {
      await clearSession();
      await storeCloudUser(null);
      return null;
    }
    throw error;
  }
}

export async function signOutCloud() {
  await cloudLogout();
  await clearSession();
  await storeCloudUser(null);
  await bindWorkspace(null);
}

export async function deleteCloudUserAccount(password: string) {
  await cloudDeleteAccount(password);
  await clearSession();
  await storeCloudUser(null);
  await bindWorkspace(null);
}

export async function registerThisDevice() {
  return registerCloudDevice(await getDeviceId(store), deviceLabel());
}

export async function listCloudDevices(): Promise<CloudDevice[]> {
  return fetchCloudDevices();
}

export async function listCloudWorkspaces(): Promise<CloudWorkspace[]> {
  return fetchWorkspaces();
}

export async function createWorkspace(name: string) {
  return createCloudWorkspace(name.trim());
}

export async function renameWorkspace(workspaceId: string, name: string) {
  return renameCloudWorkspace(workspaceId, name.trim());
}

export async function removeWorkspace(workspaceId: string) {
  await deleteCloudWorkspace(workspaceId);
  const bound = await store.getMeta("workspace_id");
  if (bound === workspaceId) await bindWorkspace(null);
}

export async function inviteWorkspaceMember(
  workspaceId: string,
  email: string,
  role: string,
) {
  return inviteCloudMember(workspaceId, email.trim(), role);
}

export async function acceptInvite(code: string) {
  return acceptCloudInvite(code.trim().toUpperCase());
}

export async function changeMemberRole(
  workspaceId: string,
  userId: string,
  role: string,
) {
  return updateCloudMemberRole(workspaceId, userId, role);
}

export async function removeMember(workspaceId: string, userId: string) {
  await removeCloudMember(workspaceId, userId);
}

export async function getBoundWorkspaceId(): Promise<string | null> {
  const value = await store.getMeta("workspace_id");
  return value || null;
}

export async function bindWorkspace(
  workspaceId: string | null,
  options: { seed?: boolean } = {},
) {
  const previous = (await store.getMeta("workspace_id")) || null;
  if (previous !== workspaceId) {
    await store.setMeta("workspace_id", workspaceId ?? "");
    pendingMerge = null;
  }
  initializeActiveWorkspace(Boolean(options.seed));
}

async function localAuthorId() {
  const cloud = await getStoredCloudUser();
  return cloud?.id ?? getGuestProfile().id ?? "local-guest";
}

export async function getBranch() {
  return getCurrentBranch(store);
}

export async function getChanges(): Promise<Change[]> {
  return status(store);
}

export async function commit(message: string, entityIds: string[]) {
  return commitChanges(store, {
    message: message.trim() || "Changes",
    entityIds,
    authorId: await localAuthorId(),
    deviceId: await getDeviceId(store),
  });
}

export async function commitEverything(message: string) {
  const changes = await getChanges();
  if (!changes.length) throw new Error("There are no changes to commit.");
  return commit(
    message,
    changes.map((change) => change.entityId),
  );
}

export async function getSummary() {
  const [branch, changes, refs, aheadBehind] = await Promise.all([
    getBranch(),
    getChanges(),
    store.listRefs(),
    countAheadBehind(store),
  ]);
  const ref = refs.find((item) => item.name === branch);
  return {
    branch,
    changes,
    refs,
    ahead: aheadBehind.ahead,
    behind: aheadBehind.behind,
    hasHistory: Boolean(ref?.commitId),
    hasRemote: Boolean(ref?.remoteCommitId),
  };
}

export async function getBranches() {
  return store.listRefs();
}

export async function newBranch(name: string) {
  return createBranch(store, name);
}

export async function switchToBranch(name: string) {
  pendingMerge = null;
  return switchBranch(store, name);
}

export async function removeBranch(name: string) {
  return deleteBranch(store, name);
}

export async function getHistory(): Promise<Commit[]> {
  return historyForBranch(store);
}

export async function getCommitDetail(commitId: string) {
  const [commit, versions] = await Promise.all([
    store.getCommit(commitId),
    versionsInCommit(store, commitId),
  ]);
  const decorated = [];
  for (const version of versions) {
    const previous = version.parentId ? await store.getVersion(version.parentId) : null;
    decorated.push({ version, previous });
  }
  return { commit, versions: decorated };
}

export async function getItemHistory(entityId: string) {
  const versions = await itemHistory(store, entityId);
  const rows = [];
  for (const version of versions) {
    const commit = await store.getCommit(version.commitId);
    rows.push({ version, commit });
  }
  return rows;
}

export async function restoreItemVersion(versionId: string) {
  return restoreVersion(store, versionId);
}

export async function discard(ids: string[]) {
  await discardChanges(store, ids);
}

export function dataOfVersion(version: Version | null): EntityData | null {
  return version ? parseData(version.data) : null;
}

export async function getEntityData(entityId: string): Promise<EntityData | null> {
  const row: EntityRow | null = await store.getEntity(entityId);
  return row ? parseData(row.data) : null;
}

export async function previewLocalMerge(sourceBranch: string) {
  const branch = await getBranch();
  if (sourceBranch === branch) throw new Error("Choose another branch to merge.");
  const sourceRef = await store.getRef(sourceBranch);
  if (!sourceRef) throw new Error("Source branch not found.");
  const [mineState, theirsState, ref] = await Promise.all([
    store.getBranchState(branch),
    store.getBranchState(sourceBranch),
    store.getRef(branch),
  ]);
  const plan = await planMergeStates(store, mineState, theirsState, sourceBranch);
  pendingMerge = {
    kind: "local",
    branch,
    source: sourceBranch,
    mineState,
    theirsState,
    mineHead: ref?.commitId ?? null,
    theirsHead: sourceRef.commitId ?? null,
    plan,
  };
  return plan;
}

export function getPendingMerge() {
  return pendingMerge ? { ...pendingMerge, plan: pendingMerge.plan } : null;
}

export async function completePendingMerge(
  resolutions: Record<string, MergeResolution> = {},
  message?: string,
) {
  if (!pendingMerge) throw new Error("No merge is in progress.");
  const pending = pendingMerge;
  const commit = await completeMerge(store, {
    branch: pending.branch,
    mineState: pending.mineState,
    theirsState: pending.theirsState,
    mineHead: pending.mineHead,
    theirsHead: pending.theirsHead,
    source: pending.source,
    resolutions,
    message: message?.trim() || `Merge ${pending.source}`,
    authorId: await localAuthorId(),
    deviceId: await getDeviceId(store),
    updateRemote: pending.kind === "cloud",
  });
  pendingMerge = null;
  return commit;
}

export function clearPendingMerge() {
  pendingMerge = null;
}

async function applyFastForward(branch: string, remoteState: Map<string, string>, remoteHead: string) {
  const changes = await getChanges();
  if (changes.length) {
    throw new Error("Commit or discard your changes before pulling.");
  }
  await store.tx(async () => {
    const currentState = await store.getBranchState(branch);
    for (const entityId of currentState.keys()) {
      if (!remoteState.has(entityId)) await store.deleteEntity(entityId);
    }
    await store.replaceBranchState(branch, remoteState);
    await writeStateToWorkingTree(store, remoteState);
    await store.setRef({ name: branch, commitId: remoteHead, remoteCommitId: remoteHead });
  });
}

export async function pullCloud() {
  const workspaceId = await getBoundWorkspaceId();
  if (!workspaceId) throw new Error("Connect a cloud workspace first.");
  const branch = await getBranch();
  const localCommits = await store.listCommits();
  const have = localCommits.map((commit) => commit.id);
  const result = await cloudPull(workspaceId, branch, have);

  await store.tx(async () => {
    for (const commit of result.commits) {
      await store.insertCommit({
        id: commit.id,
        parentId: commit.parentId,
        parent2Id: commit.parent2Id,
        branch: commit.branch,
        message: commit.message,
        authorId: commit.authorId,
        deviceId: commit.deviceId,
        createdAt: commit.createdAt,
        partial: commit.partial,
      });
    }
    for (const version of result.versions) {
      await store.insertVersion({
        id: version.id,
        entityId: version.entityId,
        type: version.type,
        parentId: version.parentId,
        parent2Id: version.parent2Id,
        commitId: version.commitId,
        data: JSON.stringify(version.data),
        deleted: version.deleted,
        schemaV: version.schemaV,
      });
    }
  });

  const ref = await store.getRef(branch);
  const localHead = ref?.commitId ?? null;
  const remoteHead = result.head;
  const remoteState = new Map(
    result.entityHeads.map((head) => [head.entityId, head.versionId] as const),
  );

  if (!remoteHead) {
    await store.setRef({ name: branch, commitId: localHead, remoteCommitId: null });
    return { type: "empty" as const, incomingCommits: 0 };
  }

  const [localAncestors, remoteAncestors] = await Promise.all([
    commitAncestors(store, localHead),
    commitAncestors(store, remoteHead),
  ]);
  const localAhead = Array.from(localAncestors).some((id) => !remoteAncestors.has(id));
  const remoteAhead = Array.from(remoteAncestors).some((id) => !localAncestors.has(id));

  if (!remoteAhead) {
    await store.setRef({ name: branch, commitId: localHead, remoteCommitId: remoteHead });
    return {
      type: localAhead ? ("ahead" as const) : ("up-to-date" as const),
      incomingCommits: 0,
      remoteHead,
    };
  }
  if (!localAhead) {
    await applyFastForward(branch, remoteState, remoteHead);
    return {
      type: "fast-forward" as const,
      incomingCommits: result.commits.length,
      remoteHead,
      entities: remoteState.size,
    };
  }

  const changes = await getChanges();
  if (changes.length) {
    throw new Error("Commit or discard your changes before pulling.");
  }
  const mineState = await store.getBranchState(branch);
  const plan = await planMergeStates(store, mineState, remoteState, `cloud/${branch}`);
  pendingMerge = {
    kind: "cloud",
    branch,
    source: `cloud/${branch}`,
    mineState,
    theirsState: remoteState,
    mineHead: localHead,
    theirsHead: remoteHead,
    plan,
  };
  return {
    type: "merge-required" as const,
    incomingCommits: result.commits.length,
    remoteHead,
    plan,
  };
}

export async function pushCloud() {
  const workspaceId = await getBoundWorkspaceId();
  if (!workspaceId) throw new Error("Connect a cloud workspace first.");
  const branch = await getBranch();
  const ref = await store.getRef(branch);
  const plan = await planPush(store, branch);
  if (!plan.commits.length) {
    const remoteHead = ref?.remoteCommitId ?? null;
    return {
      ok: true,
      reason: "nothing",
      head: remoteHead,
      acceptedCommits: 0,
      acceptedVersions: 0,
    };
  }
  const result = await cloudPush(
    workspaceId,
    branch,
    ref?.remoteCommitId ?? null,
    plan.commits,
    plan.versions,
  );
  if (result.ok) {
    await store.setRef({
      name: branch,
      commitId: ref?.commitId ?? null,
      remoteCommitId: result.head,
    });
  }
  return result;
}

export async function getPushPreview() {
  const branch = await getBranch();
  const ref = await store.getRef(branch);
  const plan = await planPush(store, branch);
  return {
    branch,
    remoteHead: ref?.remoteCommitId ?? null,
    commits: plan.commits,
    versions: plan.versions,
    entityIds: Array.from(new Set(plan.versions.map((version) => version.entityId))),
  };
}

export async function autoPushEnabled() {
  return (await store.getMeta("vcs_auto_push")) === "1";
}

export async function setAutoPushEnabled(enabled: boolean) {
  await store.setMeta("vcs_auto_push", enabled ? "1" : "0");
}

export async function wifiOnlyEnabled() {
  return (await store.getMeta("vcs_wifi_only")) === "1";
}

export async function setWifiOnlyEnabled(enabled: boolean) {
  await store.setMeta("vcs_wifi_only", enabled ? "1" : "0");
}

export async function ensureIntroCompleted() {
  return (await store.getMeta("vcs_intro_done")) === "1";
}

export async function markIntroCompleted() {
  await store.setMeta("vcs_intro_done", "1");
}
