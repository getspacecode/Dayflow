import { useState } from "react";
import { Pressable, View, Share } from "react-native";
import { router } from "expo-router";
import {
  Cloud,
  HardDrive,
  LogOut,
  Plus,
  Trash2,
  UserPlus,
  Smartphone,
  RefreshCw,
  Check,
  Shield,
} from "lucide-react-native";
import Text from "@/components/ui/Text";
import Input from "@/components/ui/Input";
import Switch from "@/components/ui/Switch";
import {
  Button,
  Card,
  Dialog,
  Divider,
  ErrorBanner,
  Screen,
  SuccessBanner,
} from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import {
  acceptInvite,
  autoPushEnabled,
  bindWorkspace,
  changeMemberRole,
  createWorkspace,
  deleteCloudUserAccount,
  getBoundWorkspaceId,
  getCloudSession,
  inviteWorkspaceMember,
  listCloudDevices,
  listCloudWorkspaces,
  registerThisDevice,
  removeMember,
  removeWorkspace,
  setAutoPushEnabled,
  setWifiOnlyEnabled,
  signOutCloud,
  wifiOnlyEnabled,
} from "@/vcs/service";
import type { CloudWorkspace } from "@/vcs/adapters/cloud";
import { formatBytes, initials, relativeTime } from "@/vcs/format";

const QUOTA_BYTES = 100 * 1024 * 1024;

export default function VersionControlCloud() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const danger = getColor("danger", isDark);
  const secondary = getColor("textSecondary", isDark);
  const { data, error, loading, reload } = useVcsData(async () => {
    const [session, boundId, autoPush, wifiOnly] = await Promise.all([
      getCloudSession(),
      getBoundWorkspaceId(),
      autoPushEnabled(),
      wifiOnlyEnabled(),
    ]);
    if (!session.signedIn) {
      return {
        session,
        boundId,
        workspaces: [] as CloudWorkspace[],
        devices: [],
        autoPush,
        wifiOnly,
      };
    }
    const [workspaces, devices] = await Promise.all([
      listCloudWorkspaces(),
      listCloudDevices().catch(() => []),
    ]);
    return { session, boundId, workspaces, devices, autoPush, wifiOnly };
  });

  const [createName, setCreateName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("editor");
  const [inviteResult, setInviteResult] = useState<{ code: string; email: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CloudWorkspace | null>(null);
  const [accountDeleteVisible, setAccountDeleteVisible] = useState(false);
  const [accountPassword, setAccountPassword] = useState("");

  const activeWorkspace =
    data?.workspaces.find((workspace) => workspace.id === data.boundId) ?? null;
  const isOwner = activeWorkspace?.role === "owner";

  const runAction = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    setActionError(null);
    setSuccess(null);
    try {
      await action();
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Cloud action failed.");
    } finally {
      setBusy(null);
    }
  };

  const handleCreate = () =>
    runAction("create", async () => {
      if (!createName.trim()) throw new Error("Enter a workspace name.");
      const workspace = await createWorkspace(createName);
      await bindWorkspace(workspace.id, { seed: true });
      setCreateName("");
      setSuccess(`Created and connected "${workspace.name}".`);
    });

  const handleJoin = () =>
    runAction("join", async () => {
      if (!joinCode.trim()) throw new Error("Enter an invite code.");
      const workspace = await acceptInvite(joinCode);
      await bindWorkspace(workspace.id, { seed: workspace.refs.length === 0 });
      setJoinCode("");
      setSuccess(`Joined "${workspace.name}" and connected it.`);
    });

  const handleLocal = () =>
    runAction("local", async () => {
      await bindWorkspace(null);
      setInviteResult(null);
      setSuccess("Switched to the local workspace on this device.");
    });

  const handleConnect = (workspace: CloudWorkspace) =>
    runAction(`connect-${workspace.id}`, async () => {
      await bindWorkspace(workspace.id, { seed: workspace.refs.length === 0 });
      setInviteResult(null);
      setSuccess(`Connected to "${workspace.name}".`);
    });

  const handleInvite = () =>
    runAction("invite", async () => {
      if (!activeWorkspace) throw new Error("Connect a workspace first.");
      if (!inviteEmail.trim()) throw new Error("Enter an email to invite.");
      const result = await inviteWorkspaceMember(
        activeWorkspace.id,
        inviteEmail,
        inviteRole,
      );
      setInviteResult({ code: result.code, email: result.email });
      setInviteEmail("");
      setSuccess("Invite created. Share the code with your collaborator.");
    });

  const handleRole = (userId: string, role: "editor" | "viewer") =>
    runAction(`role-${userId}`, async () => {
      if (!activeWorkspace) return;
      await changeMemberRole(activeWorkspace.id, userId, role);
      setSuccess("Member role updated.");
    });

  const handleRemoveMember = (userId: string, name: string) =>
    runAction(`remove-${userId}`, async () => {
      if (!activeWorkspace) return;
      await removeMember(activeWorkspace.id, userId);
      setSuccess(`Removed ${name}.`);
    });

  const confirmDeleteWorkspace = () =>
    runAction("delete", async () => {
      if (!deleteTarget) return;
      await removeWorkspace(deleteTarget.id);
      setDeleteTarget(null);
      setInviteResult(null);
      setSuccess("Cloud workspace deleted. Your local data is untouched.");
    });

  const handleDeleteAccount = () =>
    runAction("delete-account", async () => {
      if (!accountPassword) throw new Error("Enter your password to delete the cloud account.");
      await deleteCloudUserAccount(accountPassword);
      setAccountPassword("");
      setAccountDeleteVisible(false);
      setInviteResult(null);
      setSuccess("Cloud account deleted. Your local data is untouched.");
    });

  const toggleAutoPush = async (value: boolean) => {
    await setAutoPushEnabled(value);
    await reload();
  };

  const toggleWifiOnly = async (value: boolean) => {
    await setWifiOnlyEnabled(value);
    await reload();
  };

  if (!data && loading) {
    return (
      <Screen title="Cloud" back>
        <Text className="py-10 text-center text-text-secondary">Loading…</Text>
      </Screen>
    );
  }

  if (data && !data.session.signedIn) {
    return (
      <Screen title="Cloud" back>
        <ErrorBanner message={error ?? actionError} />
        <SuccessBanner message={success} />
        <Card className="p-6 mt-2 items-center">
          <View className="w-16 h-16 rounded-pill bg-accent/15 items-center justify-center">
            <Cloud size={30} color={accent} />
          </View>
          <Text weight="bold" className="text-h2 text-text-primary mt-4 text-center">
            Sync across devices
          </Text>
          <Text className="text-body text-text-secondary text-center mt-2">
            Cloud sync is optional. Sign in to create or join a shared workspace and
            push branches when you choose.
          </Text>
          <Button
            label="Sign in or create account"
            onPress={() =>
              router.push("/(tabs)/profile/version-control/sign-in" as any)
            }
            className="mt-5 w-full"
          />
        </Card>
        <Card className="p-4 mt-4">
          <Text weight="semibold" className="text-body text-text-primary">
            Your data stays local
          </Text>
          <Text className="text-caption text-text-secondary mt-1">
            Signing in only enables cloud sync. Nothing is uploaded until you select a
            workspace and push a branch.
          </Text>
        </Card>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen title="Cloud" back>
        <ErrorBanner message={error ?? "Unable to load cloud settings."} />
      </Screen>
    );
  }

  const { session, workspaces, boundId, devices } = data;

  return (
    <Screen title="Cloud" back>
      <ErrorBanner message={error ?? actionError} />
      <SuccessBanner message={success} />

      <Card className="p-4 mt-2 flex-row items-center gap-3">
        <View className="w-11 h-11 rounded-pill bg-accent items-center justify-center">
          <Text weight="bold" className="text-body text-on-accent">
            {initials(session.user?.name)}
          </Text>
        </View>
        <View className="flex-1">
          <Text weight="semibold" className="text-body text-text-primary">
            {session.user?.name}
          </Text>
          <Text className="text-caption text-text-secondary">{session.user?.email}</Text>
        </View>
        <Pressable
          onPress={() =>
            runAction("signout", async () => {
              await signOutCloud();
              setInviteResult(null);
              setSuccess("Signed out. Local data is untouched.");
            })
          }
          className="w-10 h-10 rounded-pill border border-border items-center justify-center active:opacity-70"
        >
          <LogOut size={18} color={secondary} />
        </Pressable>
      </Card>

      <Text weight="semibold" className="text-h2 text-text-primary mt-6 mb-2">
        Workspaces
      </Text>
      <Card className="px-4">
        <View className="py-3">
          <View className="flex-row items-center gap-3">
            <View
              className={`w-10 h-10 rounded-card items-center justify-center ${
                !boundId ? "bg-accent" : "bg-accent/15"
              }`}
            >
              <HardDrive size={20} color={!boundId ? "#FFFFFF" : accent} />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
                  Local workspace
                </Text>
                {!boundId ? (
                  <View className="flex-row items-center gap-1 px-1.5 py-0.5 rounded-pill bg-accent/15">
                    <Check size={10} color={accent} />
                    <Text className="text-micro text-accent" weight="semibold">
                      connected
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text className="text-caption text-text-secondary mt-0.5">
                Private to this device
              </Text>
            </View>
            {boundId ? (
              <Pressable
                onPress={handleLocal}
                disabled={Boolean(busy)}
                className="px-3 py-2 rounded-chip border border-border active:opacity-70"
              >
                <Text weight="semibold" className="text-caption text-accent">
                  Switch
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
        <Divider />
        {workspaces.length ? (
          workspaces.map((workspace, index) => {
            const active = workspace.id === boundId;
            return (
              <View key={workspace.id}>
                {index > 0 ? <Divider /> : null}
                <View className="py-3">
                  <View className="flex-row items-center gap-3">
                    <View
                      className={`w-10 h-10 rounded-card items-center justify-center ${
                        active ? "bg-accent" : "bg-accent/15"
                      }`}
                    >
                      <Cloud size={20} color={active ? "#FFFFFF" : accent} />
                    </View>
                    <View className="flex-1">
                      <View className="flex-row items-center gap-2">
                        <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
                          {workspace.name}
                        </Text>
                        {active ? (
                          <View className="flex-row items-center gap-1 px-1.5 py-0.5 rounded-pill bg-accent/15">
                            <Check size={10} color={accent} />
                            <Text className="text-micro text-accent" weight="semibold">
                              connected
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text className="text-caption text-text-secondary mt-0.5">
                        {workspace.role} · {workspace.members.length} member
                        {workspace.members.length === 1 ? "" : "s"} ·{" "}
                        {formatBytes(workspace.storageBytes)}
                      </Text>
                    </View>
                    {!active ? (
                      <Pressable
                        onPress={() => handleConnect(workspace)}
                        disabled={Boolean(busy)}
                        className="px-3 py-2 rounded-chip border border-border active:opacity-70"
                      >
                        <Text weight="semibold" className="text-caption text-accent">
                          Connect
                        </Text>
                      </Pressable>
                    ) : null}
                    {workspace.role === "owner" ? (
                      <Pressable
                        onPress={() => setDeleteTarget(workspace)}
                        hitSlop={8}
                        className="p-2 active:opacity-60"
                      >
                        <Trash2 size={18} color={danger} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </View>
            );
          })
        ) : (
          <Text className="py-5 text-center text-text-secondary">
            No workspaces yet. Create one below or join with an invite code.
          </Text>
        )}
      </Card>

      {activeWorkspace ? (
        <>
          <Text weight="semibold" className="text-h2 text-text-primary mt-6 mb-2">
            {activeWorkspace.name}
          </Text>
          <Card className="p-4">
            <View className="flex-row items-center justify-between">
              <Text weight="semibold" className="text-body text-text-primary">
                Cloud storage
              </Text>
              <Text className="text-caption text-text-secondary">
                {formatBytes(activeWorkspace.storageBytes)} / {formatBytes(QUOTA_BYTES)}
              </Text>
            </View>
            <View className="h-2 rounded-pill bg-border mt-3 overflow-hidden">
              <View
                className="h-2 rounded-pill bg-accent"
                style={{
                  width: `${Math.min(100, (activeWorkspace.storageBytes / QUOTA_BYTES) * 100)}%`,
                }}
              />
            </View>
            <Text className="text-caption text-text-secondary mt-2">
              {activeWorkspace.entityCount} item{activeWorkspace.entityCount === 1 ? "" : "s"} in
              this workspace · {activeWorkspace.refs.length} branch
              {activeWorkspace.refs.length === 1 ? "" : "es"}
            </Text>
            <View className="mt-4 gap-3">
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text weight="medium" className="text-body text-text-primary">
                    Auto-push commits
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    Push committed changes automatically when online
                  </Text>
                </View>
                <Switch value={data.autoPush} onValueChange={toggleAutoPush} />
              </View>
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text weight="medium" className="text-body text-text-primary">
                    Sync on Wi-Fi only
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    Avoid using mobile data for cloud sync
                  </Text>
                </View>
                <Switch value={data.wifiOnly} onValueChange={toggleWifiOnly} />
              </View>
            </View>
          </Card>

          <Text weight="semibold" className="text-body text-text-primary mt-5 mb-2">
            Members
          </Text>
          <Card className="px-4">
            {activeWorkspace.members.map((member, index) => {
              const isSelf = member.userId === session.user?.id;
              return (
                <View key={member.userId}>
                  {index > 0 ? <Divider /> : null}
                  <View className="py-3">
                    <View className="flex-row items-center gap-3">
                      <View className="w-9 h-9 rounded-pill bg-accent/15 items-center justify-center">
                        <Text weight="semibold" className="text-caption text-accent">
                          {initials(member.name)}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
                          {member.name}
                          {isSelf ? " (you)" : ""}
                        </Text>
                        <Text className="text-caption text-text-secondary" numberOfLines={1}>
                          {member.email}
                        </Text>
                      </View>
                      {member.role === "owner" ? (
                        <View className="flex-row items-center gap-1 px-2 py-1 rounded-pill bg-accent/15">
                          <Shield size={12} color={accent} />
                          <Text className="text-micro text-accent" weight="semibold">
                            owner
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    {isOwner && !isSelf && member.role !== "owner" ? (
                      <View className="flex-row items-center gap-2 mt-3 ml-12">
                        {(["editor", "viewer"] as const).map((role) => (
                          <Pressable
                            key={role}
                            onPress={() => handleRole(member.userId, role)}
                            className={`px-3 py-1.5 rounded-pill border ${
                              member.role === role
                                ? "bg-accent border-accent"
                                : "bg-surface border-border"
                            }`}
                          >
                            <Text
                              weight="semibold"
                              className={`text-caption ${
                                member.role === role ? "text-on-accent" : "text-text-secondary"
                              }`}
                            >
                              {role}
                            </Text>
                          </Pressable>
                        ))}
                        <Pressable
                          onPress={() => handleRemoveMember(member.userId, member.name)}
                          className="ml-auto p-2 active:opacity-60"
                        >
                          <Trash2 size={16} color={danger} />
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </Card>

          {isOwner ? (
            <>
              <Text weight="semibold" className="text-body text-text-primary mt-5 mb-2">
                Invite a collaborator
              </Text>
              <Card className="p-4">
                <Input
                  icon={UserPlus}
                  placeholder="Email address"
                  value={inviteEmail}
                  onChangeText={setInviteEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
                <View className="flex-row gap-2 mt-3">
                  {(["editor", "viewer"] as const).map((role) => (
                    <Pressable
                      key={role}
                      onPress={() => setInviteRole(role)}
                      className={`flex-1 py-2.5 rounded-card border items-center ${
                        inviteRole === role
                          ? "bg-accent border-accent"
                          : "bg-surface border-border"
                      }`}
                    >
                      <Text
                        weight="semibold"
                        className={`text-caption ${
                          inviteRole === role ? "text-on-accent" : "text-text-primary"
                        }`}
                      >
                        {role === "editor" ? "Can edit" : "Can view"}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Button
                  label="Create invite code"
                  loading={busy === "invite"}
                  onPress={handleInvite}
                  className="mt-3"
                />
                {inviteResult ? (
                  <View className="mt-4 p-3 rounded-card bg-accent/10 border border-accent">
                    <Text className="text-caption text-text-secondary">
                      Invite for {inviteResult.email}
                    </Text>
                    <Text
                      selectable
                      weight="bold"
                      className="text-h2 text-accent mt-1"
                      style={{ letterSpacing: 2 }}
                    >
                      {inviteResult.code}
                    </Text>
                    <Pressable
                      onPress={() =>
                        void Share.share({
                          message: `Join my Dayflow workspace "${activeWorkspace.name}" with invite code ${inviteResult.code}`,
                        })
                      }
                      className="mt-2 active:opacity-70"
                    >
                      <Text weight="semibold" className="text-caption text-accent">
                        Share code
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </Card>
            </>
          ) : (
            <Card className="p-4 mt-4">
              <Text className="text-caption text-text-secondary">
                Only the workspace owner can invite or remove members. You joined as a{" "}
                {activeWorkspace.role}.
              </Text>
            </Card>
          )}
        </>
      ) : null}

      <Text weight="semibold" className="text-h2 text-text-primary mt-6 mb-2">
        Create or join a workspace
      </Text>
      <Card className="p-4">
        <Text weight="medium" className="text-body text-text-primary mb-2">
          New workspace
        </Text>
        <Input
          placeholder="Workspace name"
          value={createName}
          onChangeText={setCreateName}
          maxLength={80}
        />
        <Button
          label="Create and connect"
          icon={<Plus size={18} color="#FFFFFF" />}
          loading={busy === "create"}
          onPress={handleCreate}
          className="mt-3"
        />
        <Divider />
        <Text weight="medium" className="text-body text-text-primary mt-4 mb-2">
          Join with invite code
        </Text>
        <Input
          placeholder="Invite code"
          value={joinCode}
          onChangeText={setJoinCode}
          autoCapitalize="characters"
          maxLength={32}
        />
        <Button
          label="Join workspace"
          variant="secondary"
          loading={busy === "join"}
          onPress={handleJoin}
          className="mt-3"
        />
      </Card>

      <Text weight="semibold" className="text-h2 text-text-primary mt-6 mb-2">
        Devices
      </Text>
      <Card className="px-4">
        {devices.length ? (
          devices.map((device, index) => (
            <View key={device.id}>
              {index > 0 ? <Divider /> : null}
              <View className="flex-row items-center gap-3 py-3">
                <View className="w-9 h-9 rounded-card bg-accent/15 items-center justify-center">
                  <Smartphone size={18} color={accent} />
                </View>
                <View className="flex-1">
                  <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
                    {device.name}
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {device.lastSeenAt
                      ? `Last seen ${relativeTime(device.lastSeenAt)}`
                      : "Not synced yet"}
                  </Text>
                </View>
              </View>
            </View>
          ))
        ) : (
          <Text className="py-5 text-center text-text-secondary">
            No registered devices yet.
          </Text>
        )}
        <Divider />
        <Pressable
          onPress={() =>
            runAction("device", async () => {
              await registerThisDevice();
              setSuccess("This device is registered for cloud sync.");
            })
          }
          className="flex-row items-center justify-center gap-2 py-3.5 active:opacity-70"
        >
          <RefreshCw size={16} color={accent} />
          <Text weight="semibold" className="text-caption text-accent">
            Register this device
          </Text>
        </Pressable>
      </Card>

      <Pressable
        onPress={() => setAccountDeleteVisible(true)}
        className="mt-6 py-3 items-center active:opacity-60"
      >
        <Text weight="semibold" className="text-caption text-danger">
          Delete cloud account
        </Text>
      </Pressable>

      <Dialog
        visible={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name ?? ""}"?`}
        message="This deletes the cloud copy for all members. Your local Dayflow data remains on this device."
        confirmLabel="Delete workspace"
        danger
        loading={busy === "delete"}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteWorkspace}
      />

      <Dialog
        visible={accountDeleteVisible}
        title="Delete cloud account?"
        message="Your workspaces and cloud copies will be deleted. Local data is not affected. Enter your password to confirm."
        confirmLabel="Delete account"
        danger
        loading={busy === "delete-account"}
        onCancel={() => {
          setAccountDeleteVisible(false);
          setAccountPassword("");
        }}
        onConfirm={handleDeleteAccount}
      >
        <Input
          placeholder="Account password"
          value={accountPassword}
          onChangeText={setAccountPassword}
          isPassword
          autoCapitalize="none"
        />
      </Dialog>
    </Screen>
  );
}
