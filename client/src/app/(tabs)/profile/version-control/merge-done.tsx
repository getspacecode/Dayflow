import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { CheckCircle2, GitMerge } from "lucide-react-native";
import Text from "@/components/ui/Text";
import { Button, Card, Screen } from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import { getCommitDetail } from "@/vcs/service";
import { formatDateTime, relativeTime, shortId } from "@/vcs/format";

export default function VersionControlMergeDone() {
  const params = useLocalSearchParams<{ commitId?: string }>();
  const commitId = typeof params.commitId === "string" ? params.commitId : "";
  const { isDark } = useTheme();
  const success = getColor("success", isDark);
  const accent = getColor("accent", isDark);
  const { data } = useVcsData(async () => {
    if (!commitId) return null;
    try {
      return await getCommitDetail(commitId);
    } catch {
      return null;
    }
  });

  return (
    <Screen title="Merge complete" back={false}>
      <Card className="p-6 mt-4 items-center">
        <View
          className="w-16 h-16 rounded-pill items-center justify-center"
          style={{ backgroundColor: `${success}22` }}
        >
          <CheckCircle2 size={32} color={success} />
        </View>
        <Text weight="bold" className="text-h2 text-text-primary mt-4 text-center">
          Branches merged
        </Text>
        <Text className="text-body text-text-secondary mt-2 text-center">
          {data?.commit
            ? `"${data.commit.message}" was saved${data.commit.parent2Id ? " as a merge commit" : ""}.`
            : "Your changes have been merged and committed."}
        </Text>
        {data?.commit ? (
          <View className="flex-row items-center gap-2 mt-4">
            <GitMerge size={16} color={accent} />
            <Text className="text-caption text-text-secondary">
              {shortId(data.commit.id)} · {data.versions.length} snapshot
              {data.versions.length === 1 ? "" : "s"} · {relativeTime(data.commit.createdAt)}
            </Text>
          </View>
        ) : null}
        {data?.commit ? (
          <Text className="text-caption text-text-secondary mt-1">
            {formatDateTime(data.commit.createdAt)}
          </Text>
        ) : null}
      </Card>

      <Button
        label="View commit"
        disabled={!data?.commit}
        onPress={() =>
          router.replace({
            pathname: "/(tabs)/profile/version-control/history/[commitId]",
            params: { commitId },
          } as any)
        }
        className="mt-5"
      />
      <Button
        label="Back to Version Control"
        variant="secondary"
        onPress={() => router.replace("/(tabs)/profile/version-control" as any)}
        className="mt-3"
      />
    </Screen>
  );
}
