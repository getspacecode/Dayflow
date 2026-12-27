import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { CloudUpload, CheckCircle2, AlertTriangle, GitCommitHorizontal } from "lucide-react-native";
import Text from "@/components/ui/Text";
import {
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorBanner,
  Screen,
} from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import {
  getBoundWorkspaceId,
  getCloudSession,
  getPushPreview,
  pushCloud,
} from "@/vcs/service";
import { relativeTime, shortId, typeLabel } from "@/vcs/format";
import { parseData } from "@/vcs/core/entity";
import type { Version } from "@/vcs/core/types";

export function PushConfirm({
  title,
  entityId,
}: {
  title: string;
  entityId?: string;
}) {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const warning = getColor("warning", isDark);
  const success = getColor("success", isDark);
  const { data, error, loading } = useVcsData(async () => {
    const [preview, boundId, session] = await Promise.all([
      getPushPreview(),
      getBoundWorkspaceId(),
      getCloudSession(),
    ]);
    return { preview, connected: Boolean(session.signedIn && boundId) };
  });
  const [busy, setBusy] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    ok: boolean;
    reason: string | null;
    acceptedCommits: number;
    acceptedVersions: number;
    head: string | null;
  } | null>(null);

  const versions: Version[] = data
    ? entityId
      ? data.preview.versions.filter((version) => version.entityId === entityId)
      : data.preview.versions
    : [];
  const itemTitle = (() => {
    if (!entityId || !versions.length) return null;
    const parsed = parseData(versions[versions.length - 1].data) ?? {};
    return (parsed.title as string) || (parsed.name as string) || typeLabel(versions[versions.length - 1].type);
  })();

  const push = async () => {
    setBusy(true);
    setPushError(null);
    try {
      const response = await pushCloud();
      setResult(response);
    } catch (err) {
      setPushError(err instanceof Error ? err.message : "Unable to push changes.");
    } finally {
      setBusy(false);
    }
  };

  if (result?.ok) {
    return (
      <Screen title={title} back>
        <Card className="p-6 mt-4 items-center">
          <View
            className="w-16 h-16 rounded-pill items-center justify-center"
            style={{ backgroundColor: `${success}22` }}
          >
            <CheckCircle2 size={32} color={success} />
          </View>
          <Text weight="bold" className="text-h2 text-text-primary mt-4 text-center">
            {result.reason === "nothing" ? "Already up to date" : "Pushed successfully"}
          </Text>
          <Text className="text-body text-text-secondary mt-2 text-center">
            {result.reason === "nothing"
              ? "There are no new commits to upload."
              : `${result.acceptedCommits} commit${result.acceptedCommits === 1 ? "" : "s"} and ${result.acceptedVersions} snapshot${result.acceptedVersions === 1 ? "" : "s"} uploaded.`}
          </Text>
          {result.head ? (
            <Text className="text-caption text-text-secondary mt-2">
              Remote head {shortId(result.head)}
            </Text>
          ) : null}
        </Card>
        <Button
          label="Back to Version Control"
          onPress={() => router.replace("/(tabs)/profile/version-control" as any)}
          className="mt-5"
        />
      </Screen>
    );
  }

  return (
    <Screen title={title} back>
      <ErrorBanner message={error} />
      {data && !data.connected ? (
        <Card className="p-4 mt-2">
          <Text weight="semibold" className="text-body text-text-primary">
            Connect a cloud workspace first
          </Text>
          <Text className="text-caption text-text-secondary mt-1">
            Sign in and choose a workspace, then you can push this branch.
          </Text>
          <Button
            label="Open Cloud settings"
            variant="secondary"
            onPress={() => router.push("/(tabs)/profile/version-control/cloud" as any)}
            className="mt-4"
          />
        </Card>
      ) : null}

      <Card className="p-4 mt-3">
        <Text weight="semibold" className="text-body text-text-primary">
          {entityId
            ? itemTitle ?? "Selected item"
            : `Push branch "${data?.preview.branch ?? ""}"`}
        </Text>
        <Text className="text-caption text-text-secondary mt-1">
          {data?.preview.commits.length ?? 0} commit
          {(data?.preview.commits.length ?? 0) === 1 ? "" : "s"} · {versions.length} snapshot
          {versions.length === 1 ? "" : "s"}
        </Text>
        <Text className="text-caption text-text-secondary mt-2">
          {entityId
            ? "Version control syncs the full branch. This preview includes changes for this item, but pushing also uploads any other pending commits on the branch."
            : "This uploads all pending commits and snapshots on the current branch."}
        </Text>
        {data?.preview.commits.length ? (
          <View className="mt-3">
            {data.preview.commits.map((commit) => (
              <View key={commit.id} className="flex-row items-center gap-2 py-1.5">
                <GitCommitHorizontal size={16} color={accent} />
                <Text className="flex-1 text-caption text-text-primary" numberOfLines={1}>
                  {commit.message}
                </Text>
                <Text className="text-caption text-text-secondary">
                  {relativeTime(commit.createdAt)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      {entityId && versions.length ? (
        <>
          <Text weight="semibold" className="text-body text-text-primary mt-5 mb-2">
            Snapshots included
          </Text>
          <Card className="px-4">
            {versions.map((version, index) => {
              const parsed = parseData(version.data) ?? {};
              const label =
                (parsed.title as string) || (parsed.name as string) || typeLabel(version.type);
              return (
                <View key={version.id}>
                  {index > 0 ? <Divider /> : null}
                  <View className="flex-row items-center justify-between py-3">
                    <Text className="flex-1 text-body text-text-primary" numberOfLines={1}>
                      {label}
                    </Text>
                    <Text className="text-caption text-text-secondary">
                      {version.deleted ? "deleted" : shortId(version.id)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </Card>
        </>
      ) : null}

      {data?.preview.commits.length === 0 ? (
        <Card className="mt-4">
          <EmptyState
            title={loading ? "Loading…" : "Nothing to push"}
            message="Your branch has no commits that are missing from the cloud."
          />
        </Card>
      ) : null}

      {result && !result.ok ? (
        <Card className="p-4 mt-4 flex-row items-start gap-3">
          <AlertTriangle size={20} color={warning} />
          <View className="flex-1">
            <Text weight="semibold" className="text-body text-text-primary">
              {result.reason === "behind"
                ? "The cloud has newer commits"
                : result.reason === "quota"
                  ? "Cloud storage is full"
                  : "Push was not accepted"}
            </Text>
            <Text className="text-caption text-text-secondary mt-1">
              {result.reason === "behind"
                ? "Pull the latest changes before pushing again."
                : result.reason === "quota"
                  ? "Free up space or choose another workspace before pushing."
                  : "Try pulling and then push again."}
            </Text>
          </View>
        </Card>
      ) : null}

      <ErrorBanner message={pushError} />
      <Button
        label="Push to cloud"
        icon={<CloudUpload size={18} color="#FFFFFF" />}
        loading={busy}
        disabled={
          !data?.connected ||
          !data?.preview.commits.length ||
          Boolean(result && !result.ok)
        }
        onPress={push}
        className="mt-6"
      />
    </Screen>
  );
}
