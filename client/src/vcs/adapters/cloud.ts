import { gql } from "urql";
import * as SecureStore from "expo-secure-store";
import { client } from "@/data/graphql";
import type { Commit, Version } from "@/vcs/core/types";

export interface CloudUser {
  id: string;
  name: string;
  email: string;
}

export interface CloudMember {
  userId: string;
  name: string;
  email: string;
  role: "owner" | "editor" | "viewer";
  joinedAt: string;
}

export interface CloudRef {
  name: string;
  commitId: string | null;
}

export interface CloudWorkspace {
  id: string;
  name: string;
  ownerId: string;
  role: "owner" | "editor" | "viewer";
  createdAt: string;
  members: CloudMember[];
  refs: CloudRef[];
  storageBytes: number;
  entityCount: number;
}

export interface CloudDevice {
  id: string;
  name: string;
  lastSeenAt: string | null;
}

const LoginDocument = gql`
  mutation CloudLogin($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user {
        id
        name
        email
      }
    }
  }
`;

const RegisterDocument = gql`
  mutation CloudRegister(
    $name: String!
    $email: String!
    $password: String!
    $passwordConfirmation: String!
  ) {
    register(
      name: $name
      email: $email
      password: $password
      passwordConfirmation: $passwordConfirmation
    ) {
      token
      user {
        id
        name
        email
      }
    }
  }
`;

const CloudMeDocument = gql`
  query CloudMe {
    me {
      id
      name
      email
    }
  }
`;

const CloudLogoutDocument = gql`
  mutation CloudLogout {
    logout
  }
`;

const CloudDeleteAccountDocument = gql`
  mutation CloudDeleteAccount($password: String!) {
    deleteAccount(password: $password)
  }
`;

const WorkspacesDocument = gql`
  query Workspaces {
    workspaces {
      id
      name
      ownerId
      role
      createdAt
      storageBytes
      entityCount
      members {
        userId
        name
        email
        role
        joinedAt
      }
      refs {
        name
        commitId
      }
    }
  }
`;

const CreateWorkspaceDocument = gql`
  mutation CreateWorkspace($name: String!) {
    createWorkspace(name: $name) {
      id
      name
      ownerId
      role
      createdAt
      storageBytes
      entityCount
      members {
        userId
        name
        email
        role
        joinedAt
      }
      refs {
        name
        commitId
      }
    }
  }
`;

const RenameWorkspaceDocument = gql`
  mutation RenameWorkspace($workspaceId: ID!, $name: String!) {
    renameWorkspace(workspaceId: $workspaceId, name: $name) {
      id
      name
    }
  }
`;

const DeleteWorkspaceDocument = gql`
  mutation DeleteWorkspace($workspaceId: ID!) {
    deleteWorkspace(workspaceId: $workspaceId)
  }
`;

const InviteWorkspaceMemberDocument = gql`
  mutation InviteWorkspaceMember(
    $workspaceId: ID!
    $email: String!
    $role: String!
  ) {
    inviteWorkspaceMember(
      workspaceId: $workspaceId
      email: $email
      role: $role
    ) {
      id
      code
      email
      role
      expiresAt
    }
  }
`;

const AcceptWorkspaceInviteDocument = gql`
  mutation AcceptWorkspaceInvite($code: String!) {
    acceptWorkspaceInvite(code: $code) {
      id
      name
      ownerId
      role
      createdAt
      storageBytes
      entityCount
      members {
        userId
        name
        email
        role
        joinedAt
      }
      refs {
        name
        commitId
      }
    }
  }
`;

const UpdateWorkspaceMemberRoleDocument = gql`
  mutation UpdateWorkspaceMemberRole(
    $workspaceId: ID!
    $userId: ID!
    $role: String!
  ) {
    updateWorkspaceMemberRole(
      workspaceId: $workspaceId
      userId: $userId
      role: $role
    ) {
      userId
      name
      email
      role
      joinedAt
    }
  }
`;

const RemoveWorkspaceMemberDocument = gql`
  mutation RemoveWorkspaceMember($workspaceId: ID!, $userId: ID!) {
    removeWorkspaceMember(workspaceId: $workspaceId, userId: $userId)
  }
`;

const CloudDevicesDocument = gql`
  query CloudDevices {
    cloudDevices {
      id
      name
      lastSeenAt
    }
  }
`;

const RegisterCloudDeviceDocument = gql`
  mutation RegisterCloudDevice($deviceId: String!, $name: String!) {
    registerDevice(deviceId: $deviceId, name: $name) {
      id
      name
      lastSeenAt
    }
  }
`;

const VcsPullDocument = gql`
  query VcsPull($workspaceId: ID!, $branch: String!, $have: [ID!]!) {
    pull(workspaceId: $workspaceId, branch: $branch, have: $have) {
      head
      refs {
        name
        commitId
      }
      commits {
        id
        parentId
        parent2Id
        branch
        message
        authorId
        authorName
        deviceId
        createdAt
        partial
      }
      versions {
        id
        entityId
        type
        parentId
        parent2Id
        commitId
        data
        deleted
        schemaV
      }
      entityHeads {
        entityId
        versionId
      }
    }
  }
`;

const VcsPushDocument = gql`
  mutation VcsPush(
    $workspaceId: ID!
    $branch: String!
    $expectedHead: ID
    $commits: [CommitInput!]!
    $versions: [VersionInput!]!
  ) {
    push(
      workspaceId: $workspaceId
      branch: $branch
      expectedHead: $expectedHead
      commits: $commits
      versions: $versions
    ) {
      ok
      reason
      head
      acceptedCommits
      acceptedVersions
    }
  }
`;

async function run<T>(promise: Promise<{ data?: T; error?: any }>): Promise<T> {
  const result = await promise;
  if (result.error) throw new Error(result.error.message ?? "Cloud request failed.");
  if (!result.data) throw new Error("Empty cloud response.");
  return result.data;
}

export async function getStoredCloudUser(): Promise<CloudUser | null> {
  const raw = await SecureStore.getItemAsync("cloud_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CloudUser;
  } catch {
    return null;
  }
}

export async function storeCloudUser(user: CloudUser | null) {
  if (user) await SecureStore.setItemAsync("cloud_user", JSON.stringify(user));
  else await SecureStore.deleteItemAsync("cloud_user");
}

export async function cloudLogin(email: string, password: string) {
  const data = await run<{ login: { token: string; user: CloudUser } }>(
    client
      .mutation(LoginDocument, { email, password }, { requestPolicy: "network-only" })
      .toPromise(),
  );
  return data.login;
}

export async function cloudRegister(
  name: string,
  email: string,
  password: string,
  passwordConfirmation: string,
) {
  const data = await run<{ register: { token: string; user: CloudUser } }>(
    client
      .mutation(
        RegisterDocument,
        { name, email, password, passwordConfirmation },
        { requestPolicy: "network-only" },
      )
      .toPromise(),
  );
  return data.register;
}

export async function cloudMe() {
  const data = await run<{ me: CloudUser }>(
    client.query(CloudMeDocument, {}, { requestPolicy: "network-only" }).toPromise(),
  );
  return data.me;
}

export async function cloudLogout() {
  try {
    await client
      .mutation(CloudLogoutDocument, {}, { requestPolicy: "network-only" })
      .toPromise();
  } catch {
    // token may already be gone
  }
}

export async function cloudDeleteAccount(password: string) {
  await run<{ deleteAccount: boolean }>(
    client
      .mutation(CloudDeleteAccountDocument, { password }, { requestPolicy: "network-only" })
      .toPromise(),
  );
}

export async function fetchWorkspaces(): Promise<CloudWorkspace[]> {
  const data = await run<{ workspaces: CloudWorkspace[] }>(
    client.query(WorkspacesDocument, {}, { requestPolicy: "network-only" }).toPromise(),
  );
  return data.workspaces;
}

export async function createCloudWorkspace(name: string): Promise<CloudWorkspace> {
  const data = await run<{ createWorkspace: CloudWorkspace }>(
    client
      .mutation(CreateWorkspaceDocument, { name }, { requestPolicy: "network-only" })
      .toPromise(),
  );
  return data.createWorkspace;
}

export async function renameCloudWorkspace(workspaceId: string, name: string) {
  await run(
    client
      .mutation(RenameWorkspaceDocument, { workspaceId, name }, { requestPolicy: "network-only" })
      .toPromise(),
  );
}

export async function deleteCloudWorkspace(workspaceId: string) {
  await run(
    client
      .mutation(DeleteWorkspaceDocument, { workspaceId }, { requestPolicy: "network-only" })
      .toPromise(),
  );
}

export async function inviteCloudMember(workspaceId: string, email: string, role: string) {
  const data = await run<{
    inviteWorkspaceMember: { id: string; code: string; email: string; role: string; expiresAt: string };
  }>(
    client
      .mutation(
        InviteWorkspaceMemberDocument,
        { workspaceId, email, role },
        { requestPolicy: "network-only" },
      )
      .toPromise(),
  );
  return data.inviteWorkspaceMember;
}

export async function acceptCloudInvite(code: string) {
  const data = await run<{ acceptWorkspaceInvite: CloudWorkspace }>(
    client
      .mutation(AcceptWorkspaceInviteDocument, { code }, { requestPolicy: "network-only" })
      .toPromise(),
  );
  return data.acceptWorkspaceInvite;
}

export async function updateCloudMemberRole(workspaceId: string, userId: string, role: string) {
  const data = await run<{ updateWorkspaceMemberRole: CloudMember }>(
    client
      .mutation(
        UpdateWorkspaceMemberRoleDocument,
        { workspaceId, userId, role },
        { requestPolicy: "network-only" },
      )
      .toPromise(),
  );
  return data.updateWorkspaceMemberRole;
}

export async function removeCloudMember(workspaceId: string, userId: string) {
  await run(
    client
      .mutation(RemoveWorkspaceMemberDocument, { workspaceId, userId }, { requestPolicy: "network-only" })
      .toPromise(),
  );
}

export async function fetchCloudDevices(): Promise<CloudDevice[]> {
  const data = await run<{ cloudDevices: CloudDevice[] }>(
    client.query(CloudDevicesDocument, {}, { requestPolicy: "network-only" }).toPromise(),
  );
  return data.cloudDevices;
}

export async function registerCloudDevice(deviceId: string, name: string) {
  const data = await run<{ registerDevice: CloudDevice }>(
    client
      .mutation(
        RegisterCloudDeviceDocument,
        { deviceId, name },
        { requestPolicy: "network-only" },
      )
      .toPromise(),
  );
  return data.registerDevice;
}

export async function cloudPull(workspaceId: string, branch: string, have: string[]) {
  const data = await run<{
    pull: {
      head: string | null;
      refs: CloudRef[];
      commits: {
        id: string;
        parentId: string | null;
        parent2Id: string | null;
        branch: string;
        message: string;
        authorId: string;
        authorName: string;
        deviceId: string;
        createdAt: number;
        partial: boolean;
      }[];
      versions: {
        id: string;
        entityId: string;
        type: string;
        parentId: string | null;
        parent2Id: string | null;
        commitId: string;
        data: any;
        deleted: boolean;
        schemaV: number;
      }[];
      entityHeads: { entityId: string; versionId: string }[];
    };
  }>(
    client
      .query(
        VcsPullDocument,
        { workspaceId, branch, have },
        { requestPolicy: "network-only" },
      )
      .toPromise(),
  );
  return data.pull;
}

export async function cloudPush(
  workspaceId: string,
  branch: string,
  expectedHead: string | null,
  commits: Commit[],
  versions: Version[],
) {
  const data = await run<{
    push: {
      ok: boolean;
      reason: string | null;
      head: string | null;
      acceptedCommits: number;
      acceptedVersions: number;
    };
  }>(
    client
      .mutation(
        VcsPushDocument,
        {
          workspaceId,
          branch,
          expectedHead,
          commits: commits.map((commit) => ({
            id: commit.id,
            parentId: commit.parentId,
            parent2Id: commit.parent2Id,
            branch: commit.branch,
            message: commit.message,
            authorId: commit.authorId,
            deviceId: commit.deviceId,
            createdAt: commit.createdAt,
            partial: commit.partial,
          })),
          versions: versions.map((version) => ({
            id: version.id,
            entityId: version.entityId,
            type: version.type,
            parentId: version.parentId,
            parent2Id: version.parent2Id,
            commitId: version.commitId,
            data: JSON.parse(version.data),
            deleted: version.deleted,
            schemaV: version.schemaV,
          })),
        },
        { requestPolicy: "network-only" },
      )
      .toPromise(),
  );
  return data.push;
}
