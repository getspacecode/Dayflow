import test from "node:test";
import assert from "node:assert/strict";

import "../src/vcs/entities/index.ts";
import { MemoryStore } from "../src/vcs/core/memoryStore.ts";
import {
  commitChanges,
  createBranch,
  discardChanges,
  planMergeStates,
  restoreVersion,
  status,
  ulid,
  completeMerge,
  writeStateToWorkingTree,
} from "../src/vcs/core/engine.ts";
import { rowFromData } from "../src/vcs/core/engine.ts";

async function updateEntity(store, id, patch) {
  const row = await store.getEntity(id);
  const data = { ...JSON.parse(row.data), ...patch, id };
  await store.upsertEntity(rowFromData(id, row.type, data, patch.__deleted ?? row.deleted, row.baseVersion));
}


function now(offset = 0) {
  return new Date(Date.UTC(2026, 0, 1, 0, 0, offset)).toISOString();
}

async function addTask(store, title, extra = {}) {
  const id = ulid();
  const data = {
    id,
    title,
    notes: "",
    completed: false,
    tagIds: [],
    createdAt: now(),
    updatedAt: now(),
    deletedAt: null,
    ...extra,
  };
  await store.upsertEntity(rowFromData(id, "tasks", data, false, null));
  return id;
}

async function commitAll(store, message) {
  const changes = await status(store);
  return commitChanges(store, {
    message,
    entityIds: changes.map((change) => change.entityId),
    authorId: "test-author",
    deviceId: "test-device",
  });
}

test("commit then status is clean", async () => {
  const store = new MemoryStore();
  await store.setMeta("current_branch", "main");
  await addTask(store, "Write plan");
  assert.equal((await status(store)).length, 1);
  const result = await commitAll(store, "Initial");
  assert.equal(result.versions.length, 1);
  assert.equal((await status(store)).length, 0);
});

test("branch edits on different fields merge silently", async () => {
  const store = new MemoryStore();
  await store.setMeta("current_branch", "main");
  const id = await addTask(store, "Task");
  await commitAll(store, "Initial");
  await createBranch(store, "other");

  await updateEntity(store, id, { title: "Mine", updatedAt: now(10) });
  await commitAll(store, "Rename mine");

  const { switchBranch } = await import("../src/vcs/core/engine.ts");
  await switchBranch(store, "main");
  await updateEntity(store, id, { notes: "Theirs notes", updatedAt: now(20) });
  await commitAll(store, "Add notes");

  const mineState = await store.getBranchState("main");
  const theirsState = await store.getBranchState("other");
  const plan = await planMergeStates(store, mineState, theirsState, "other");
  assert.equal(plan.conflicts.length, 0);
  const entry = plan.entries.find((item) => item.entityId === id);
  assert.equal(entry.result.title, "Mine");
  assert.equal(entry.result.notes, "Theirs notes");
});

test("same overlapping text edit reports conflict with all versions", async () => {
  const store = new MemoryStore();
  await store.setMeta("current_branch", "main");
  const id = ulid();
  await store.upsertEntity(
    rowFromData(
      id,
      "notes",
      { id, title: "Note", content: "one\ntwo", createdAt: now(), updatedAt: now() },
      false,
      null,
    ),
  );
  await commitAll(store, "Initial note");
  await createBranch(store, "other");

  await updateEntity(store, id, { content: "one\nMINE", updatedAt: now(10) });
  await commitAll(store, "Mine note");

  const { switchBranch } = await import("../src/vcs/core/engine.ts");
  await switchBranch(store, "main");
  await updateEntity(store, id, { content: "one\nTHEIRS", updatedAt: now(20) });
  await commitAll(store, "Theirs note");

  const plan = await planMergeStates(
    store,
    await store.getBranchState("main"),
    await store.getBranchState("other"),
    "other",
  );
  assert.equal(plan.conflicts.length, 1);
  assert.equal(plan.conflicts[0].field, "content");
  assert.equal(plan.conflicts[0].base.content, "one\ntwo");
  assert.equal(plan.conflicts[0].mine.content, "one\nTHEIRS");
  assert.equal(plan.conflicts[0].theirs.content, "one\nMINE");
});

test("delete versus edit is a conflict and resolution completes a merge commit", async () => {
  const store = new MemoryStore();
  await store.setMeta("current_branch", "main");
  const id = await addTask(store, "Delete me");
  await commitAll(store, "Initial");
  await createBranch(store, "other");
  const { switchBranch, getCurrentBranch } = await import("../src/vcs/core/engine.ts");
  await switchBranch(store, "main");

  await updateEntity(store, id, { deletedAt: now(10), updatedAt: now(10) });
  await store.upsertEntity({ ...(await store.getEntity(id)), deleted: true });
  await commitAll(store, "Delete on main");

  const mainHead = (await store.getRef("main"))?.commitId ?? null;
  await switchBranch(store, "other");
  await updateEntity(store, id, { title: "Edited", updatedAt: now(20) });
  const otherHead = (await commitAll(store, "Edit on other")).commit.id;
  const otherState = await store.getBranchState("other");
  await switchBranch(store, "main");
  const mainState = await store.getBranchState("main");
  const plan = await planMergeStates(store, mainState, otherState, "other");
  assert.equal(plan.conflicts.length, 1);
  assert.equal(plan.conflicts[0].kind, "delete");
  const commit = await completeMerge(store, {
    branch: await getCurrentBranch(store),
    mineState: mainState,
    theirsState: otherState,
    mineHead: mainHead,
    theirsHead: otherHead,
    source: "other",
    resolutions: { [id]: { strategy: "theirs" } },
    authorId: "test-author",
    deviceId: "test-device",
  });
  assert.equal(commit.parent2Id, otherHead);
  const restored = await store.getEntity(id);
  assert.equal(restored.deleted, false);
  assert.equal(JSON.parse(restored.data).title, "Edited");
});

test("restore creates uncommitted working change and history remains intact", async () => {
  const store = new MemoryStore();
  await store.setMeta("current_branch", "main");
  const id = await addTask(store, "First");
  const first = await commitAll(store, "First");
  await updateEntity(store, id, { title: "Second", updatedAt: now(30) });
  await commitAll(store, "Second");
  await restoreVersion(store, first.versions[0].id);
  const changes = await status(store);
  assert.equal(changes.length, 1);
  assert.equal(changes[0].status, "M");
  assert.equal((await store.listVersionsByEntity(id)).length, 2);
});

test("discard restores branch state for modified item", async () => {
  const store = new MemoryStore();
  await store.setMeta("current_branch", "main");
  const id = await addTask(store, "Keep");
  await commitAll(store, "Initial");
  await updateEntity(store, id, { title: "Changed", updatedAt: now(40) });
  assert.equal((await status(store)).length, 1);
  await discardChanges(store, [id]);
  assert.equal((await status(store)).length, 0);
  assert.equal(JSON.parse((await store.getEntity(id)).data).title, "Keep");
});

test("writeStateToWorkingTree uses version type when entity was absent", async () => {
  const store = new MemoryStore();
  const id = ulid();
  await store.insertVersion({
    id: ulid(),
    entityId: id,
    type: "notes",
    parentId: null,
    parent2Id: null,
    commitId: "c1",
    data: JSON.stringify({ id, title: "Remote", content: "x", updatedAt: now() }),
    deleted: false,
    schemaV: 1,
  });
  const versionId = (await store.listVersionsByEntity(id))[0].id;
  await writeStateToWorkingTree(store, new Map([[id, versionId]]));
  assert.equal((await store.getEntity(id)).type, "notes");
});
