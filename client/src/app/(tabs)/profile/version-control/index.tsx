import { useEffect } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  Cloud,
  Clock,
  History,
} from "lucide-react-native";
import {
  Card,
  ChangeRow,
  Divider,
  EmptyState,
  ErrorBanner,
  IconTile,
  Screen,
} from "@/components/vcs/VcsUI";
import Text from "@/components/ui/Text";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import {
  ensureIntroCompleted,
  getBoundWorkspaceId,
  getCloudSession,
  getHistory,
  getSummary,
  listCloudWorkspaces,
} from "@/vcs/service";
import { shortId, relativeTime } from "@/vcs/format";

export default function VersionControlHome() {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const { data, error, loading } = useVcsData(async () => {
    const [summary, history, session, introDone, boundId] = await Promise.all([
      getSummary(),
      getHistory(),
      getCloudSession(),
      ensureIntroCompleted(),
      getBoundWorkspaceId(),
    ]);
    let workspaceName: string | null = null;
    if (session.signedIn && boundId) {
      try {
        const workspaces = await listCloudWorkspaces();
        workspaceName = workspaces.find((item) => item.id === boundId)?.name ?? null;
      } catch {
        workspaceName = null;
      }
    }
    return { summary, history, session, introDone, workspaceName };
  });

  useEffect(() => {
    if (data && !data.summary.hasHistory && !data.introDone) {
      router.replace(
        "/(tabs)/profile/version-control/intro" as any,
      );
    }
  }, [data]);

  if (loading && !data) {
    return (
      <Screen title="Version Control" back>
        <View className="py-10 items-center">
          <Text className="text-text-secondary">Loading…</Text>
        </View>
      </Screen>
    );
  }
  if (!data) {
    return (
      <Screen title="Version Control" back>
        <ErrorBanner message={error ?? "Unable to load version control."} />
      </Screen>
    );
  }

  const { summary, history, session, workspaceName } = data;
  const syncLabel =
    summary.ahead > 0
      ? `${summary.ahead} to push`
      : summary.behind > 0
        ? `${summary.behind} to pull`
        : summary.hasRemote
          ? "Up to date"
          : "Local only";

  return (
    <Screen title="Version Control" back>
      <ErrorBanner message={error} />
      <Card className="p-4 mt-2">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View className="w-9 h-9 rounded-pill bg-accent/15 items-center justify-center">
              <GitBranch size={18} color={getColor("accent", isDark)} />
            </View>
            <View>
              <Text className="text-caption text-text-secondary">Current branch</Text>
              <Text weight="semibold" className="text-body text-text-primary">
                {summary.branch}
              </Text>
            </View>
          </View>
          <View className="px-3 py-1 rounded-pill bg-surface border border-border">
            <Text className="text-caption text-text-secondary">{syncLabel}</Text>
          </View>
        </View>
        <Text className="text-caption text-text-secondary mt-3">
          {session.signedIn
            ? workspaceName
              ? `Cloud · ${workspaceName}`
              : "Cloud account · No workspace connected"
            : "Cloud not connected"}
        </Text>
      </Card>

      <View className="flex-row gap-3 mt-4">
        <IconTile
          icon={<GitCommitHorizontal size={24} color={getColor("accent", isDark)} />}
          label="Changes"
          badge={summary.changes.length}
          onPress={() => router.push("/(tabs)/profile/version-control/changes" as any)}
        />
        <IconTile
          icon={<ArrowUpFromLine size={24} color="#10B981" />}
          label="Push"
          badge={summary.ahead}
          onPress={() => router.push("/(tabs)/profile/version-control/push" as any)}
        />
        <IconTile
          icon={<ArrowDownToLine size={24} color="#F59E0B" />}
          label="Pull"
          badge={summary.behind}
          onPress={() => router.push("/(tabs)/profile/version-control/pull" as any)}
        />
      </View>
      <View className="flex-row gap-3 mt-3">
        <IconTile
          icon={<GitBranch size={24} color="#8B5CF6" />}
          label="Branches"
          onPress={() => router.push("/(tabs)/profile/version-control/branches" as any)}
        />
        <IconTile
          icon={<GitMerge size={24} color="#EC4899" />}
          label="Merge"
          onPress={() => router.push("/(tabs)/profile/version-control/merge" as any)}
        />
        <IconTile
          icon={<Cloud size={24} color="#06B6D4" />}
          label="Cloud"
          onPress={() => router.push("/(tabs)/profile/version-control/cloud" as any)}
        />
      </View>

      <View className="flex-row items-center justify-between mt-8 mb-1">
        <Text weight="semibold" className="text-h2 text-text-primary">
          Uncommitted changes
        </Text>
        {summary.changes.length > 0 ? (
          <Text
            weight="medium"
            className="text-caption text-accent"
            onPress={() => router.push("/(tabs)/profile/version-control/changes" as any)}
          >
            See all
          </Text>
        ) : null}
      </View>
      <Card className="px-4 mt-2">
        {summary.changes.length ? (
          <>
            {summary.changes.slice(0, 3).map((change, index) => (
              <View key={change.entityId}>
                {index > 0 ? <Divider /> : null}
                <ChangeRow
                  change={change}
                  onPress={() =>
                    router.push({
                      pathname: "/(tabs)/profile/version-control/item",
                      params: { id: change.entityId },
                    } as any)
                  }
                />
              </View>
            ))}
          </>
        ) : (
          <EmptyState
            icon={<Clock size={28} color={secondary} />}
            title="Everything is saved"
            message="New edits will appear here until you commit them."
          />
        )}
      </Card>

      <View className="flex-row items-center justify-between mt-8 mb-1">
        <Text weight="semibold" className="text-h2 text-text-primary">
          Recent activity
        </Text>
        <Text
          weight="medium"
          className="text-caption text-accent"
          onPress={() => router.push("/(tabs)/profile/version-control/history" as any)}
        >
          View history
        </Text>
      </View>
      <Card className="px-4 mt-2">
        {history.length ? (
          history.slice(0, 3).map((commit, index) => (
            <View key={commit.id}>
              {index > 0 ? <Divider /> : null}
              <View className="flex-row items-center gap-3 py-3">
                <View className="w-9 h-9 rounded-pill bg-accent/15 items-center justify-center">
                  <History size={18} color={getColor("accent", isDark)} />
                </View>
                <View className="flex-1">
                  <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
                    {commit.message}
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {shortId(commit.id)} · {relativeTime(commit.createdAt)}
                  </Text>
                </View>
              </View>
            </View>
          ))
        ) : (
          <EmptyState
            title="No commits yet"
            message="Create your first version to start tracking changes."
          />
        )}
      </Card>
    </Screen>
  );
}
