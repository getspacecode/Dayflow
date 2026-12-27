import { View, Pressable } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import Text from "@/components/ui/Text";
import {
  Card,
  ChangeIcon,
  Divider,
  EmptyState,
  ErrorBanner,
  Screen,
  StatusBadge,
} from "@/components/vcs/VcsUI";
import { useVcsData } from "@/vcs/hooks";
import { getCommitDetail } from "@/vcs/service";
import { formatDateTime, relativeTime, shortId, typeLabel } from "@/vcs/format";
import { parseData } from "@/vcs/core/entity";

export default function VersionControlCommitDetail() {
  const params = useLocalSearchParams<{ commitId?: string }>();
  const commitId = typeof params.commitId === "string" ? params.commitId : "";
  const { data, error, loading } = useVcsData(async () => {
    if (!commitId) throw new Error("Commit not found.");
    return getCommitDetail(commitId);
  });

  return (
    <Screen title="Commit" back>
      <ErrorBanner message={error} />
      {data?.commit ? (
        <>
          <Card className="p-4 mt-2">
            <Text weight="semibold" className="text-h2 text-text-primary">
              {data.commit.message}
            </Text>
            <Text className="text-caption text-text-secondary mt-2">
              {shortId(data.commit.id)} · {data.commit.branch}
            </Text>
            <Text className="text-caption text-text-secondary mt-0.5">
              {formatDateTime(data.commit.createdAt)} · {relativeTime(data.commit.createdAt)}
            </Text>
            {data.commit.parent2Id ? (
              <Text className="text-caption text-text-secondary mt-0.5">
                Merge commit · {shortId(data.commit.parentId)} + {shortId(data.commit.parent2Id)}
              </Text>
            ) : null}
          </Card>

          <Text weight="semibold" className="text-body text-text-primary mt-6 mb-2">
            Changed items
          </Text>
          <Card className="px-4">
            {data.versions.length ? (
              data.versions.map(({ version }, index) => {
                const parsed = parseData(version.data) ?? {};
                const title =
                  (parsed.title as string) ||
                  (parsed.name as string) ||
                  (parsed.email as string) ||
                  typeLabel(version.type);
                const status = version.deleted
                  ? "D"
                  : version.parentId
                    ? "M"
                    : "A";
                return (
                  <View key={version.id}>
                    {index > 0 ? <Divider /> : null}
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: "/(tabs)/profile/version-control/diff",
                          params: { versionId: version.id },
                        } as any)
                      }
                      className="flex-row items-center gap-3 py-3 active:opacity-70"
                    >
                      <ChangeIcon type={version.type} />
                      <View className="flex-1">
                        <Text
                          weight="semibold"
                          className="text-body text-text-primary"
                          numberOfLines={1}
                        >
                          {title}
                        </Text>
                        <Text className="text-caption text-text-secondary">
                          {typeLabel(version.type)}
                          {version.parent2Id ? " · merged" : ""}
                        </Text>
                      </View>
                      <StatusBadge status={status} />
                    </Pressable>
                  </View>
                );
              })
            ) : (
              <EmptyState
                title={loading ? "Loading…" : "No item changes"}
                message="This commit has no versioned item snapshots."
              />
            )}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
