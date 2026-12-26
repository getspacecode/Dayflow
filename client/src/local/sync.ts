import { gql } from "urql";
import { saveSession } from "@/api/auth";
import { client } from "@/data/graphql";
import {
  clearLocalRecords,
  exportDirtyLocalChanges,
  markAllClean,
  SYNC_ENTITIES,
  upsertServerRecord,
  type LocalEntity,
  type LocalRecord,
} from "./db";

const LoginDocument = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user {
        id
        name
        email
        email_verified_at
        profile_photo_path
        profile_photo_url
      }
    }
  }
`;

const RegisterDocument = gql`
  mutation Register(
    $name: String!
    $email: String!
    $password: String!
    $passwordConfirmation: String!
    $seedDefaults: Boolean
  ) {
    register(
      name: $name
      email: $email
      password: $password
      passwordConfirmation: $passwordConfirmation
      seedDefaults: $seedDefaults
    ) {
      token
      user {
        id
        name
        email
        email_verified_at
        profile_photo_path
        profile_photo_url
      }
    }
  }
`;

const SyncPushDocument = gql`
  mutation SyncPush($changes: String!) {
    syncPush(changes: $changes)
  }
`;

const SyncPullDocument = gql`
  query SyncPull($since: String) {
    syncPull(since: $since)
  }
`;

type SyncAuthPayload = {
  login?: { token: string } | null;
  register?: { token: string } | null;
};

type SyncPullData = { syncPull: string };
type SyncPushData = { syncPush: string };

export async function authenticateForSync(
  mode: "login" | "register",
  fields: { name?: string; email: string; password: string },
) {
  const result =
    mode === "login"
      ? await client
          .mutation<SyncAuthPayload>(LoginDocument, {
            email: fields.email,
            password: fields.password,
          })
          .toPromise()
      : await client
          .mutation<SyncAuthPayload>(RegisterDocument, {
            name: fields.name ?? "",
            email: fields.email,
            password: fields.password,
            passwordConfirmation: fields.password,
            seedDefaults: false,
          })
          .toPromise();

  if (result.error) {
    throw new Error(result.error.message);
  }

  const payload = mode === "login" ? result.data?.login : result.data?.register;
  if (!payload?.token) {
    throw new Error("Could not authenticate for sync.");
  }

  await saveSession(payload.token);
}

export async function pushLocalChanges() {
  const changes = exportDirtyLocalChanges();
  if (Object.keys(changes).length === 0) return;

  const result = await client
    .mutation<SyncPushData>(SyncPushDocument, {
      changes: JSON.stringify(changes),
    })
    .toPromise();

  if (result.error) {
    throw new Error(result.error.message);
  }
}

async function fetchRemoteChanges() {
  const result = await client
    .query<SyncPullData>(
      SyncPullDocument,
      { since: null },
      { requestPolicy: "network-only" },
    )
    .toPromise();

  if (result.error) {
    throw new Error(result.error.message);
  }

  return typeof result.data?.syncPull === "string"
    ? (JSON.parse(result.data.syncPull) as Record<string, LocalRecord[]>)
    : {};
}

function applyRemoteChanges(payload: Record<string, LocalRecord[]>) {
  for (const entity of SYNC_ENTITIES) {
    const records = payload[entity];
    if (!Array.isArray(records)) continue;
    for (const record of records) {
      if (!record?.id) continue;
      upsertServerRecord(entity as LocalEntity, record);
    }
  }
}

export async function pullRemoteChanges() {
  const payload = await fetchRemoteChanges();
  applyRemoteChanges(payload);
  return payload;
}

export async function backupToAccount() {
  await pushLocalChanges();
  await pullRemoteChanges();
  markAllClean();
}

export async function restoreFromAccount() {
  const payload = await fetchRemoteChanges();
  clearLocalRecords();
  applyRemoteChanges(payload);
  markAllClean();
}

export async function authenticateAndSync(
  authMode: "login" | "register",
  fields: { name?: string; email: string; password: string },
  syncMode: "backup" | "restore",
) {
  await authenticateForSync(authMode, fields);
  if (syncMode === "backup") {
    await backupToAccount();
  } else {
    await restoreFromAccount();
  }
}
