import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { ArrowDownToLine, CheckCircle2 } from "lucide-react-native";
import Text from "@/components/ui/Text";
import { Button, Card, ErrorBanner, Screen } from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import {
  getBoundWorkspaceId,
  getCloudSession,
  getSummary,
  listCloudWorkspaces,
  pullCloud,
} from "@/vcs/service";

type PullResult =
  | { type: "empty"; incomingCommits: number }
  | { type: "up-to-date"; incomingCommits: number; remoteHead?: string | null }
  | { type: "ahead"; incomingCommits: number; remoteHead?: string | null }
  | { type: "fast-forward"; incomingCommits: number; remoteHead?: string | null; entities?: number }
  | { type: "merge-required"; incomingCommits: number; remoteHead?: string | null };

export default function VersionControlPull() {
  const { isDark } = useTheme();
  const success = getColor("success", isDark);
  const accent = getColor("accent", isDark);
  const { data, error, loading, reload } = useVcsData(async () => {
    const [summary, session, boundId] = await Promise.all([
      getSummary(),
      getCloudSession(),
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
    return { summary, session, workspaceName, connected: Boolean(session.signedIn && boundId) };
  });
  const [busy, setBusy] = useState(false);
  const [pullError, setPullError] = useState<string | null>(null);
  const [result, setResult] = useState<PullResult | null>(null);

  const pull = async () => {
    setBusy(true);
    setPullError(null);
    try {
      const response = await pullCloud();
      if (response.type === "merge-required") {
        router.replace("/(tabs)/profile/version-control/merge" as any);
        return;
      }
      setResult(response);
      await reload();
    } catch (err) {
      setPullError(err instanceof Error ? err.message : "Unable to pull changes.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Pull" back>
      <ErrorBanner message={error} />
      {data && !data.connected ? (
        <Card className="p-4 mt-2">
          <Text weight="semibold" className="text-body text-text-primary">
            Connect a cloud workspace first
          </Text>
          <Text className="text-caption text-text-secondary mt-1">
            Sign in and connect a workspace to pull changes from other devices.
          </Text>
          <Button
            label="Open Cloud settings"
            variant="secondary"
            onPress={() => router.push("/(tabs)/profile/version-control/cloud" as any)}
            className="mt-4"
          />
        </Card>
      ) : (
        <>
          <Card className="p-4 mt-2">
            <View className="flex-row items-center gap-3">
              <View className="w-11 h-11 rounded-card bg-accent/15 items-center justify-center">
                <ArrowDownToLine size={22} color={accent} />
              </View>
              <View className="flex-1">
                <Text weight="semibold" className="text-body text-text-primary">
                  {data?.workspaceName ?? "Cloud workspace"}
                </Text>
                <Text className="text-caption text-text-secondary">
                  Current branch: {data?.summary.branch ?? "main"}
                </Text>
              </View>
            </View>
            <Text className="text-caption text-text-secondary mt-3">
              {data?.summary.behind
                ? `${data.summary.behind} remote commit${data.summary.behind === 1 ? "" : "s"} ready to pull.`
                : data?.summary.hasRemote
                  ? "Your branch appears up to date with the cloud."
                  : "No remote history has been pulled for this branch yet."}
            </Text>
            {data?.summary.changes.length ? (
              <Text className="text-caption text-warning mt-2">
                You have uncommitted changes. Commit or discard them before pulling.
              </Text>
            ) : null}
          </Card>

          {result ? (
            <Card className="p-5 mt-4 items-center">
              {result.type === "fast-forward" ? (
                <>
                  <CheckCircle2 size={30} color={success} />
                  <Text weight="semibold" className="text-body text-text-primary mt-2">
                    Pulled successfully
                  </Text>
                  <Text className="text-caption text-text-secondary mt-1 text-center">
                    Updated {result.entities ?? 0} item{result.entities === 1 ? "" : "s"} from{" "}
                    {result.incomingCommits} commit{result.incomingCommits === 1 ? "" : "s"}.
                  </Text>
                </>
              ) : result.type === "up-to-date" ? (
                <>
                  <CheckCircle2 size={30} color={success} />
                  <Text weight="semibold" className="text-body text-text-primary mt-2">
                    Already up to date
                  </Text>
                  <Text className="text-caption text-text-secondary mt-1 text-center">
                    There are no new remote commits to pull.
                  </Text>
                </>
              ) : result.type === "ahead" ? (
                <>
                  <CheckCircle2 size={30} color={success} />
                  <Text weight="semibold" className="text-body text-text-primary mt-2">
                    You are ahead of the cloud
                  </Text>
                  <Text className="text-caption text-text-secondary mt-1 text-center">
                    Nothing to pull. Push your local commits to share them.
                  </Text>
                </>
              ) : (
                <>
                  <CheckCircle2 size={30} color={success} />
                  <Text weight="semibold" className="text-body text-text-primary mt-2">
                    {result.type === "empty" ? "Nothing on the cloud yet" : "Nothing to pull"}
                  </Text>
                  <Text className="text-caption text-text-secondary mt-1 text-center">
                    Push this branch to upload your local history.
                  </Text>
                </>
              )}
            </Card>
          ) : null}

          <ErrorBanner message={pullError} />
          <Button
            label={result ? "Pull again" : "Pull from cloud"}
            loading={busy || loading}
            disabled={Boolean(result && (result.type === "ahead" || result.type === "up-to-date"))}
            onPress={pull}
            className="mt-5"
          />
          {result?.type === "fast-forward" ? (
            <Button
              label="Open Version Control"
              variant="secondary"
              onPress={() => router.replace("/(tabs)/profile/version-control" as any)}
              className="mt-3"
            />
          ) : null}
        </>
      )}
    </Screen>
  );
}
