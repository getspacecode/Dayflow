import { View, Pressable } from "react-native";
import { router } from "expo-router";
import { Layers, List, Package } from "lucide-react-native";
import Text from "@/components/ui/Text";
import {
  Button,
  Card,
  ChangeIcon,
  Divider,
  EmptyState,
  ErrorBanner,
  Screen,
} from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import { getPushPreview, store } from "@/vcs/service";
import { typeLabel, relativeTime } from "@/vcs/format";
import { parseData } from "@/vcs/core/entity";

export default function VersionControlPush() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const { data, error, loading } = useVcsData(async () => {
    const preview = await getPushPreview();
    const items = [];
    for (const entityId of preview.entityIds) {
      const versions = preview.versions.filter((version) => version.entityId === entityId);
      const latest = versions[versions.length - 1];
      const row = await store.getEntity(entityId);
      const parsed = (row ? parseData(row.data) : latest ? parseData(latest.data) : {}) ?? {};
      items.push({
        entityId,
        type: latest?.type ?? row?.type ?? "notes",
        title:
          (parsed.title as string) ||
          (parsed.name as string) ||
          (parsed.email as string) ||
          typeLabel(latest?.type ?? "notes"),
        versionCount: versions.length,
      });
    }
    return { preview, items };
  });

  return (
    <Screen title="Push" back>
      <ErrorBanner message={error} />
      <Card className="p-4 mt-2">
        <View className="flex-row items-center gap-3">
          <View className="w-11 h-11 rounded-card bg-accent/15 items-center justify-center">
            <Layers size={22} color={accent} />
          </View>
          <View className="flex-1">
            <Text weight="semibold" className="text-body text-text-primary">
              {data?.preview.branch ?? "Current branch"}
            </Text>
            <Text className="text-caption text-text-secondary">
              {data?.preview.commits.length ?? 0} unpushed commit
              {(data?.preview.commits.length ?? 0) === 1 ? "" : "s"} ·{" "}
              {data?.preview.versions.length ?? 0} snapshots
            </Text>
          </View>
        </View>
      </Card>

      <Text weight="semibold" className="text-body text-text-primary mt-5">
        What would you like to push?
      </Text>
      <View className="flex-row gap-2 mt-2">
        <View className="flex-1 items-center py-3 rounded-card bg-accent/15 border border-accent">
          <Layers size={20} color={accent} />
          <Text weight="semibold" className="text-caption text-accent mt-1">
            Collections
          </Text>
        </View>
        <Pressable
          onPress={() =>
            router.push("/(tabs)/profile/version-control/push-all" as any)
          }
          className="flex-1 items-center py-3 rounded-card bg-surface border border-border active:opacity-70"
        >
          <Package size={20} color={getColor("textSecondary", isDark)} />
          <Text weight="semibold" className="text-caption text-text-secondary mt-1">
            Everything
          </Text>
        </Pressable>
        <View className="flex-1 items-center py-3 rounded-card bg-surface border border-border opacity-60">
          <List size={20} color={getColor("textSecondary", isDark)} />
          <Text weight="semibold" className="text-caption text-text-secondary mt-1">
            One item
          </Text>
        </View>
      </View>
      <Text className="text-caption text-text-secondary mt-2">
        This release syncs the full branch. Pick a collection below to preview its
        snapshots, then push the branch.
      </Text>

      <Card className="px-4 mt-4">
        {data?.items.length ? (
          data.items.map((item, index) => (
            <View key={item.entityId}>
              {index > 0 ? <Divider /> : null}
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/profile/version-control/push-item",
                    params: { id: item.entityId },
                  } as any)
                }
                className="flex-row items-center gap-3 py-3 active:opacity-70"
              >
                <ChangeIcon type={item.type} />
                <View className="flex-1">
                  <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {typeLabel(item.type)} · {item.versionCount} snapshot
                    {item.versionCount === 1 ? "" : "s"}
                  </Text>
                </View>
                <Text weight="semibold" className="text-caption text-accent">
                  View
                </Text>
              </Pressable>
            </View>
          ))
        ) : (
          <EmptyState
            title={loading ? "Loading…" : "Everything is pushed"}
            message="There are no new commits or item snapshots to upload."
          />
        )}
      </Card>

      {data?.items.length ? (
        <Text className="text-caption text-text-secondary mt-3">
          Last commit {relativeTime(data.preview.commits[data.preview.commits.length - 1]?.createdAt)}
        </Text>
      ) : null}

      <Button
        label="Continue to push everything"
        disabled={!data?.preview.commits.length}
        onPress={() =>
          router.push("/(tabs)/profile/version-control/push-all" as any)
        }
        className="mt-5"
      />
    </Screen>
  );
}
