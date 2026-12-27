import { View, Pressable } from "react-native";
import { router } from "expo-router";
import { GitCommitHorizontal, GitBranch } from "lucide-react-native";
import Text from "@/components/ui/Text";
import { Card, Divider, EmptyState, ErrorBanner, Screen } from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import { getBranch, getHistory } from "@/vcs/service";
import { relativeTime, shortId } from "@/vcs/format";

export default function VersionControlHistory() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const { data, error, loading } = useVcsData(async () => {
    const [history, branch] = await Promise.all([getHistory(), getBranch()]);
    return { history, branch };
  });

  return (
    <Screen title="History" back>
      {data ? (
        <View className="flex-row items-center gap-2 mt-2">
          <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-pill bg-accent/15">
            <GitBranch size={14} color={accent} />
            <Text weight="semibold" className="text-caption text-accent">
              {data.branch}
            </Text>
          </View>
          <Text className="text-caption text-text-secondary">
            {data.history.length} commit{data.history.length === 1 ? "" : "s"}
          </Text>
        </View>
      ) : null}

      <ErrorBanner message={error} />

      <Card className="px-4 mt-4">
        {data?.history.length ? (
          data.history.map((commit, index) => (
            <View key={commit.id}>
              {index > 0 ? <Divider /> : null}
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/profile/version-control/history/[commitId]",
                    params: { commitId: commit.id },
                  } as any)
                }
                className="flex-row items-center gap-3 py-3.5 active:opacity-70"
              >
                <View className="w-10 h-10 rounded-pill bg-accent/15 items-center justify-center">
                  <GitCommitHorizontal size={20} color={accent} />
                </View>
                <View className="flex-1">
                  <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
                    {commit.message}
                  </Text>
                  <Text className="text-caption text-text-secondary mt-0.5">
                    {shortId(commit.id)} · {relativeTime(commit.createdAt)}
                    {commit.parent2Id ? " · merge" : ""}
                  </Text>
                </View>
              </Pressable>
            </View>
          ))
        ) : (
          <EmptyState
            title={loading ? "Loading…" : "No commits yet"}
            message="Commit your changes to build a history you can return to."
          />
        )}
      </Card>
    </Screen>
  );
}
