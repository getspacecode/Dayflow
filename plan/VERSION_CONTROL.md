# Dayflow version control: implementation guide

Goal: every item (task, note, event, habit, goal, project, area, tag, transaction) lives in SQLite on the phone. On top of that sits a git-like layer: **commits, branches, push, pull, merge, history, restore**, with a cloud copy you control item by item.

The three things that matter most, and how this design serves them:

| Requirement | Design decision |
|---|---|
| **Collaborative** | Immutable history + server that only accepts fast-forward pushes. Two people (or two devices) never overwrite each other. Divergence is resolved by a merge on the client. Workspaces have members and roles. |
| **Adaptable** | The sync engine knows nothing about tasks or notes. Each item type is a small **entity definition** (fields + merge rule). New type or new field = one file, no engine change. |
| **Maintainable** | One pure TypeScript package (`vcs-core`) with no React, no SQLite, no network inside. Everything else (SQLite, GraphQL, UI) is a thin adapter around it. The core is tested with plain unit tests. |

The screens that go with this are in `version-control-screens.zip` (ids 92 to 113). Numbers in brackets below, like `[95]`, point at them.

---

## 1. The mental model (git, translated)

| Git | Dayflow |
|---|---|
| file | **entity** (one task, one note...) |
| blob (file content at a point in time) | **version**: immutable JSON of one entity |
| commit | **commit**: a message + the list of versions it created, pointing at its parent(s) |
| branch | **ref**: a name pointing at the newest commit |
| working tree | the normal app tables (`entities`) |
| index / staging | the checkbox list on the Changes screen `[95]` |
| remote (`origin`) | the cloud workspace |
| `push` / `pull` | send / receive commits and versions |
| `merge` | three-way merge of two branches, per entity, per field |
| `checkout <commit> -- file` | **Restore** `[110]` |

**One deliberate difference from git: the unit of history is the entity, not the whole repo.**
Git stores a snapshot of the whole tree per commit, which makes "push only this one note" awkward. Dayflow keeps a version chain *per entity* and a commit is just a labelled bundle of versions. That gives you what the Push screens `[102 to 104]` need: send one item, a collection, or everything, without rewriting history.

---

## 2. Data model (SQLite, local)

Use ULIDs for every id (sortable, generated offline, no collisions between devices).

```sql
-- 2.1 The live app data (what every screen reads). Same as you have today, plus 3 columns.
CREATE TABLE entities (
  id          TEXT PRIMARY KEY,          -- ULID
  type        TEXT NOT NULL,             -- 'task' | 'note' | 'event' | ...
  data        TEXT NOT NULL,             -- JSON of the fields, validated by the entity definition
  deleted     INTEGER NOT NULL DEFAULT 0,-- tombstone, never DELETE rows that were committed
  base_version TEXT,                     -- version this row was last synced to (null = never committed)
  updated_at  INTEGER NOT NULL
);
CREATE INDEX entities_type ON entities(type, deleted);

-- 2.2 Immutable history. Append only. Never UPDATE or DELETE.
CREATE TABLE versions (
  id          TEXT PRIMARY KEY,          -- ULID
  entity_id   TEXT NOT NULL,
  parent_id   TEXT,                      -- previous version of THIS entity (null for first)
  parent2_id  TEXT,                      -- second parent, only for merge versions
  commit_id   TEXT NOT NULL,
  data        TEXT NOT NULL,             -- full JSON snapshot of the entity (not a diff)
  deleted     INTEGER NOT NULL DEFAULT 0,
  schema_v    INTEGER NOT NULL           -- entity schema version when written, for migrations
);
CREATE INDEX versions_entity ON versions(entity_id);

CREATE TABLE commits (
  id          TEXT PRIMARY KEY,          -- ULID
  parent_id   TEXT,
  parent2_id  TEXT,                      -- set on merge commits
  branch      TEXT NOT NULL,             -- branch it was created on
  message     TEXT NOT NULL,
  author_id   TEXT NOT NULL,
  device_id   TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  partial     INTEGER NOT NULL DEFAULT 0 -- 1 if only some of its versions are on the server
);

-- 2.3 Branches and remotes
CREATE TABLE refs (
  name        TEXT PRIMARY KEY,          -- 'main', 'spanish-plan'
  commit_id   TEXT,
  remote_commit_id TEXT                  -- where the cloud's copy was at last sync
);
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);   -- current_branch, device_id, workspace_id

-- 2.4 What each branch looks like (like git's tree, but as a lookup table)
CREATE TABLE branch_state (
  branch      TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  version_id  TEXT NOT NULL,
  PRIMARY KEY (branch, entity_id)
);
```

Why `branch_state`: to answer "what does item X look like on branch Y" in one indexed lookup, without walking history. It is updated inside the same transaction as a commit or merge. It is also what makes the **Changes** list cheap: a change is any `entities` row whose `base_version` differs from `branch_state.version_id` for the current branch, or whose data hash differs.

**Rules that keep this maintainable**
1. `versions` and `commits` are append only. Mistakes are fixed by a *new* commit (revert), never by editing history.
2. Deleting an item sets `deleted = 1`. It is a normal change that can be committed, pulled, merged and restored.
3. Everything that mutates history happens inside one SQLite transaction (`db.withTransactionAsync`).
4. Store a **full snapshot per version**, not a diff. It costs a few KB, and it makes restore, diff and merge trivial. Compress later if storage ever matters.

---

## 3. Entity definitions: how the system stays adaptable

The engine only talks to this interface. Adding a type or field never touches the engine.

```ts
// vcs-core/entity.ts
import { z } from "zod";

export type MergeRule = "last-writer" | "text" | "set" | "manual";

export interface EntityDef<T extends z.ZodTypeAny = z.ZodTypeAny> {
  type: string;                        // 'task'
  schemaVersion: number;               // bump when fields change
  schema: T;                           // validation
  title: (d: z.infer<T>) => string;    // shown in Changes / History
  fields: Record<string, MergeRule>;   // how each field merges (default "last-writer")
  migrate?: (oldData: any, fromVersion: number) => any;
}

export const registry = new Map<string, EntityDef>();
export const define = (def: EntityDef) => registry.set(def.type, def);
```

```ts
// entities/task.ts
define({
  type: "task",
  schemaVersion: 2,
  schema: z.object({
    title: z.string(),
    notes: z.string().default(""),
    dueAt: z.string().nullable(),
    priority: z.number().int().min(0).max(3),
    tags: z.array(z.string()),          // ids
    projectId: z.string().nullable(),
    completed: z.boolean(),
  }),
  title: (d) => d.title,
  fields: {
    title: "last-writer",
    notes: "text",                      // three-way text merge
    tags: "set",                        // union/diff of items, never a conflict
    dueAt: "manual",                    // both changed it differently = ask the user
  },
  migrate: (old, from) => (from < 2 ? { ...old, tags: old.tags ?? [] } : old),
});
```

**Adding a feature later** (for example `estimateMinutes` on tasks): add the field to the schema, bump `schemaVersion`, write 1 line in `migrate`. Old versions are migrated lazily when read. Old clients keep working because unknown fields are preserved (use `.passthrough()` if you want newer data to survive on older apps).

---

## 4. The core operations

All of these are pure functions or take a small `Store` interface. No React in here.

```ts
// vcs-core/store.ts  (the only thing adapters must implement)
export interface Store {
  tx<T>(fn: () => Promise<T>): Promise<T>;
  getCommit(id: string): Promise<Commit | null>;
  getVersion(id: string): Promise<Version | null>;
  getBranchState(branch: string): Promise<Map<string, string>>; // entityId -> versionId
  // ...insert/update helpers
}
```

### 4.1 Status (the Changes screen `[95]`)
For each row in `entities`, compare its content hash with the version in `branch_state[currentBranch]`.
- no version yet: **A** (added)
- hash differs: **M** (modified)
- `deleted = 1` and version not deleted: **D**
Cheap trick: store `hash` (sha-1 of canonical JSON) next to `base_version` so you do not parse JSON for every row.

### 4.2 Commit
```ts
async function commit(store, { message, entityIds, author, device }) {
  return store.tx(async () => {
    const branch = await store.currentBranch();
    const head = await store.getRef(branch);
    const c: Commit = { id: ulid(), parentId: head, branch, message, authorId: author, deviceId: device, createdAt: Date.now() };
    for (const id of entityIds) {                       // only what is ticked on [95]
      const row = await store.getEntity(id);
      const prev = (await store.getBranchState(branch)).get(id) ?? null;
      const v = { id: ulid(), entityId: id, parentId: prev, commitId: c.id, data: row.data, deleted: row.deleted, schemaV: def(row.type).schemaVersion };
      await store.insertVersion(v);
      await store.setBranchState(branch, id, v.id);
      await store.markSynced(id, v.id);                 // base_version = v.id
    }
    await store.insertCommit(c);
    await store.setRef(branch, c.id);
    return c;
  });
}
```
**Partial commits are natural**: only the ticked items get versions. The rest stay as uncommitted changes. This is the "stage" step.

### 4.3 Branches `[99 to 101]`
- **Create**: `refs.insert(name, headOfCurrent)` and copy `branch_state` rows (`INSERT ... SELECT`). O(items), runs in milliseconds for a personal app.
- **Switch**: write the other branch's versions into `entities`. If there are uncommitted changes `[101]`, either (a) commit first, or (b) carry them over if the entity is unchanged on both branches, otherwise refuse that item and ask.
- **Delete**: remove the ref and its `branch_state`. Commits stay (they may be reachable from other branches). A later "garbage collect" can remove unreachable commits, but you can skip it for a long time.

### 4.4 Merge `[106 to 109]` (the heart of it)
Merge is **per entity, three-way**. For each entity touched on either side:

```
base   = the newest version both branches share (common ancestor on that entity's chain)
mine   = version on the current branch
theirs = version on the source branch
```
| Situation | Result |
|---|---|
| `mine == theirs` | nothing to do |
| `mine == base` | take **theirs** (fast-forward that entity) |
| `theirs == base` | keep **mine** |
| both changed | merge **field by field** (below) |
| one deleted, the other edited | **conflict** (ask: keep edited or delete) |

Field by field, using the `fields` map from the entity definition:

```ts
function mergeEntity(def: EntityDef, base: any, mine: any, theirs: any) {
  const out: any = {}; const conflicts: string[] = [];
  for (const key of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    const b = base?.[key], m = mine[key], t = theirs[key];
    if (equal(m, t)) { out[key] = m; continue; }
    if (equal(m, b)) { out[key] = t; continue; }       // only they changed it
    if (equal(t, b)) { out[key] = m; continue; }       // only I changed it
    // both changed it differently
    switch (def.fields[key] ?? "last-writer") {
      case "set":    out[key] = mergeSets(b, m, t); break;                 // arrays of ids
      case "text": { const r = diff3(m, b, t); r.conflict ? conflicts.push(key) : (out[key] = r.result); break; }
      case "manual": conflicts.push(key); break;
      default:       out[key] = newer(mine, theirs)[key];                  // last-writer
    }
  }
  return { data: out, conflicts };
}
```
- Use the `node-diff3` package for the `text` rule (line based). It is what makes the notes screen `[108]` work. If a conflict is found, show Mine / Theirs / Both and let the person edit the result.
- Items with no conflicts merge silently. In practice this is almost everything, because two people rarely edit the **same field** of the **same item**.
- The result is a **merge commit** with two parents (`parent_id`, `parent2_id`) and merge versions with `parent2_id` set, so the next merge finds the right ancestor.

**Finding the base** for one entity: walk both version chains back via `parent_id`/`parent2_id` until they meet. Chains are short (an item rarely has more than dozens of versions), so a simple set-intersection walk is fine.

**After merging, run an integrity pass.** Because entities reference each other (`task.projectId`), a merge can leave a dangling reference (one side deleted the project, the other added a task to it). Run `repair()` that nulls the field or flags the item. Keep this as one small function per entity type in the definition (`validateRefs`).

---

## 5. Cloud: sync protocol (Laravel + Postgres)

Keep the server **dumb**. It stores commits and versions and moves a ref atomically. It never merges. All merging happens on clients, so the logic exists exactly once.

### 5.1 Tables (mirror the local ones, plus ownership)
```
workspaces(id, name, owner_id)
workspace_members(workspace_id, user_id, role)           -- owner | editor | viewer
commits(id, workspace_id, parent_id, parent2_id, branch, message, author_id, device_id, created_at, partial)
versions(id, workspace_id, entity_id, parent_id, parent2_id, commit_id, data jsonb, deleted, schema_v)
refs(workspace_id, name, commit_id)                      -- the cloud's branches
devices(id, user_id, name, last_seen_at)
```
`data` is `jsonb`, so adding a field needs **no server migration**.

### 5.2 API (GraphQL, to match your Lighthouse setup; REST works the same)
```graphql
type Query {
  refs(workspaceId: ID!): [Ref!]!
  # Everything after what the client already has. `since` = the commit ids the client has per branch.
  pull(workspaceId: ID!, branch: String!, have: [ID!]!, scope: Scope): PullResult!
}
type Mutation {
  push(workspaceId: ID!, branch: String!, expectedHead: ID, commits: [CommitInput!]!, versions: [VersionInput!]!): PushResult!
}
input Scope { types: [String!], entityIds: [ID!] }          # the "One item / Collection / Everything" picker
```

### 5.3 Push (the rule that makes collaboration safe)
```
server.push(branch, expectedHead, commits, versions):
  BEGIN
    current = refs[branch].commit_id
    if current != expectedHead:  ROLLBACK, return { ok: false, reason: "behind", head: current }
    check role >= editor
    insert commits, versions   (idempotent: ignore ids that already exist)
    refs[branch] = last commit
  COMMIT
```
- **Fast-forward only**, exactly like git. If the cloud moved since you last pulled, the push is rejected with `behind`, the app runs **Pull**, then **Merge** if needed, then pushes again. The server never has to decide anything.
- The check-and-set inside one transaction (`SELECT ... FOR UPDATE` on the ref row) is what stops two devices from overwriting each other.
- Idempotent inserts make retries after a bad connection safe.

### 5.4 Pull
Client sends the commit ids it already has. Server returns commits and versions it does not (walk back from `refs[branch]` until reaching a known commit). The client stores them, then:
- nothing local is ahead: **fast-forward** the branch, done
- local commits exist too: it is a divergence, run the same **merge** as for branches, with the cloud branch as "theirs" `[105]`

### 5.5 Scoped push and pull (the "just this note" feature)
Because the unit of history is the entity version, a scoped push just filters:
```
versionsToSend = unpushed versions WHERE entity matches scope
commitsToSend  = their commits, with commit.partial = true if some of its versions were left out
```
The server stores a partial commit as-is. When the rest are pushed later, the server fills in the remaining versions for the same commit id (idempotent insert) and clears `partial`.
`refs[branch]` for a scoped push moves per entity, not per commit. To keep that honest, store a `entity_heads(workspace_id, branch, entity_id, version_id)` table on the server (same shape as `branch_state`) and do the compare-and-set **per entity** for scoped pushes. Full pushes use the commit ref as above.
This is the one place the design is more complex than git. Build "Everything" first and add scoped push second (see rollout).

---

## 6. Collaboration

- **Workspace** = the cloud space a group shares. A personal account is just a workspace with one member. Roles: `owner` (manage members, delete), `editor` (push), `viewer` (pull only).
- **Who did what**: every commit stores `author_id` and `device_id`. History `[96]` shows "Ana tablet, Mon".
- **Many people, one branch**: normal git flow. Pull before push, merge when behind.
- **Safe experiments**: people work on their own branch `ana/new-pricing`, then merge to `main` when ready. Protect `main` later with a server flag `requires_merge_commit` or editor-only push if you want review.
- **Offline first**: everything except push/pull works with no connection. Commits are local until pushed.
- **Live updates (optional, later)**: after a successful push the server sends a lightweight "branch moved" ping (Firebase Cloud Messaging, or a websocket). The client then shows a "1 to pull" badge on the hub `[92]`. Do not auto-merge in the background. The person pulls when ready.
- **Clock skew**: never use timestamps for correctness. Order by the commit graph. Timestamps are only for display and for the "last-writer" tie-break, where a small error is harmless.

---

## 7. Maintainability: how to keep this healthy

### 7.1 Folder layout
```
client/src/
  vcs/
    core/            # PURE TypeScript. No imports from react, expo or graphql.
      entity.ts      # EntityDef, registry
      status.ts      # what changed
      commit.ts
      merge.ts       # mergeEntity, mergeBranches
      history.ts     # restore, revert, per-item history
      sync.ts        # push/pull planning (what to send, what to merge)
      store.ts       # Store interface
    adapters/
      sqliteStore.ts # Store on expo-sqlite
      cloud.ts       # GraphQL client for push/pull
    entities/        # one file per type: task.ts, note.ts, ...
    hooks/           # useStatus(), useBranches(), useHistory() for the screens
  app/(tabs)/profile/version-control/...   # the screens [92..113]
server/
  app/VersionControl/   # PushAction, PullAction, RefRepository (no merge logic here)
```
Rule: `core/` may not import from outside `core/` and `entities/`. Enforce with an ESLint `no-restricted-imports` rule.

### 7.2 Testing (this is the real safety net)
- Put `core/` under plain unit tests (Vitest or Jest), using an **in-memory `Store`**. They run in milliseconds.
- Must-have tests:
  1. commit then status is clean
  2. branch, edit on both sides, merge: non-overlapping field edits merge silently
  3. both edit the same text field: conflict is reported with all three versions
  4. edit vs delete conflict
  5. merge is **symmetric** where it should be (A into B equals B into A for non-conflicting data)
  6. push rejected when behind, accepted after pull and merge
  7. scoped push then full push ends in the same cloud state as one full push
  8. restore an old version, then history still shows everything (nothing was lost)
- Add a **property test** (`fast-check`): generate random edit sequences on two branches, merge, and assert no item is lost or duplicated and every version's parent exists.

### 7.3 Evolving without breaking
- `schema_v` on every version plus `migrate()` per entity keeps old history readable.
- Sync protocol gets a `protocolVersion` header. The server refuses clients that are too old with a clear "update the app" message instead of corrupting data.
- Never rename a stored field. Add a new one and migrate. History keeps the old name, which is fine.

### 7.4 Observability
Add a hidden **Sync log** screen listing the last 100 operations (push, pull, merge, with counts and errors). Almost every future bug report will be answered by it.

---

## 8. How each screen maps to code

| Screen | Id | What it calls |
|---|---|---|
| Version control hub | 92 | `useStatus()`, `useBranch()`, counts from `refs` (ahead/behind via `remote_commit_id`) |
| Intro, account | 93, 94 | creates `meta.device_id`, first commit "First version" of all items, cloud sign-in |
| Changes and commit | 95 | `status()`, `commit()` |
| History, detail, item diff | 96, 97, 98 | `listCommits(branch)`, `versionsOf(commit)`, `diff(versionA, versionB)` |
| Branches, new, switch | 99, 100, 101 | `createBranch`, `switchBranch` (with the carry-over rule in 4.3) |
| Push (3 scopes) | 102 to 104 | `planPush(scope)` returns what will be sent, `push()` |
| Pull | 105 | `pull()`, then `planMerge()` if diverged |
| Merge, conflicts, note merge, done | 106 to 109 | `planMerge(source)` returns auto results plus conflicts, user answers, `completeMerge(resolutions)` |
| Item history | 110 | `versionsOfEntity(id)`, `restore(versionId)` (creates a new uncommitted change) |
| Cloud account | 111 | devices, storage, `auto push` setting |
| Discard | 112 | `discard(entityIds)` writes the branch's version back into `entities` |
| Item menu | 113 | entry points for item history and single-item push |

**Always show the plan before doing anything** (push preview, merge preview). `planPush` and `planMerge` are pure and return a description. The screens render it, and only then does the user confirm. This is why the screens have summaries like "9 items, 2 conflicts". It also makes the logic easy to test.

---

## 9. Rollout plan (do it in this order)

1. **Foundation**: ids as ULIDs, `entities` table with `deleted`, entity definitions for your existing types, move reads and writes to SQLite.
2. **Local history**: `commit`, status, History, item history, Restore, Discard. Already useful with no account.
3. **Branches**: create, switch, delete.
4. **Merge between local branches**: the three-way merge engine, with the conflict screens. Finish and test this before any cloud work.
5. **Cloud, Everything only**: accounts, workspaces, push/pull with fast-forward rule, pull-then-merge.
6. **Scoped push and pull**: one item, collection (`entity_heads` on the server).
7. **Collaboration**: members, roles, "branch moved" notifications.
8. **Polish**: sync log, auto push, garbage collection, compression of old versions.

Steps 1 to 4 need no backend at all, and they are where almost all the hard thinking is. If those are solid, the cloud is the easy part.

---

## 10. Things to decide early (cheap now, painful later)

- **Text conflicts**: line-based `diff3` is enough for notes. If people will edit the *same note at the same time*, a CRDT (Yjs) for the note body is the upgrade path. The `text` rule is already a single seam where you can swap it.
- **Large attachments** (images later): store them outside `data`, content addressed by hash, and put only the hash in the version.
- **Finance**: transactions are append mostly, so they merge cleanly. Do not store balances as a field. Compute them from transactions, otherwise two devices will both "update" the balance and conflict.
- **Habit check-ins and completed counters**: model them as separate small entities (one per check-in) instead of an incrementing number on the habit. Same reason as balances.
- **Encryption**: if you want the cloud not to read the data, encrypt `data` on the client before push. This works with this design because the server never merges. Decide it at the start, adding it later means re-uploading everything.
