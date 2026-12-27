import { View, Pressable } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Clock,
  CloudUpload,
  RotateCcw,
  GitCommitHorizontal,
  ChevronRight,
} from "lucide-react-native";
import Text from "@/components/ui/Text";
import { Card, ChangeIcon, Screen } from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import { getChanges, getEntityData } from "@/vcs/service";
import { typeLabel } from "@/vcs/format";

export default function VersionControlItemMenu() {
  const params = useLocalSearchParams<{ id?: string; type?: string }>();
  const entityId = typeof params.id === "string" ? params.id : "";
  const fallbackType = typeof params.type === "string" ? params.type : "notes";
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const { data } = useVcsData(async () => {
    const [entity, changes] = await Promise.all([
      entityId ? getEntityData(entityId) : Promise.resolve(null),
      getChanges(),
    ]);
    return { entity, change: changes.find((item) => item.entityId === entityId) ?? null };
  });
  const title =
    (data?.entity?.title as string) ||
    (data?.entity?.name as string) ||
    (data?.change?.title as string) ||
    "Item";
  const type = data?.change?.type ?? fallbackType;

  const actions = [
    {
      icon: Clock,
      title: "Version history",
      message: "See saved versions and restore an earlier one",
      onPress: () =>
        router.push({
          pathname: "/(tabs)/profile/version-control/item",
          params: { id: entityId },
        } as any),
    },
    {
      icon: CloudUpload,
      title: "Push this item",
      message: "Preview this item's snapshots before pushing the branch",
      onPress: () =>
        router.push({
          pathname: "/(tabs)/profile/version-control/push-item",
          params: { id: entityId },
        } as any),
    },
    {
      icon: GitCommitHorizontal,
      title: "Review changes",
      message: "Include or exclude this item in your next commit",
      onPress: () =>
        router.push("/(tabs)/profile/version-control/changes" as any),
    },
    ...(data?.change
      ? [
          {
            icon: RotateCcw,
            title: "Discard changes",
            message: "Return this item to its last committed version",
            onPress: () =>
              router.push({
                pathname: "/(tabs)/profile/version-control/discard",
                params: { ids: entityId },
              } as any),
          },
        ]
      : []),
  ];

  return (
    <Screen title="Item actions" back>
      <Card className="p-4 mt-2 flex-row items-center gap-3">
        <ChangeIcon type={type} />
        <View className="flex-1">
          <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
            {title}
          </Text>
          <Text className="text-caption text-text-secondary">
            {typeLabel(type)}
            {data?.change ? " · uncommitted changes" : " · no uncommitted changes"}
          </Text>
        </View>
      </Card>

      <Card className="px-4 mt-4">
        {actions.map((action, index) => (
          <Pressable
            key={action.title}
            onPress={action.onPress}
            className={`flex-row items-center gap-3 py-3.5 active:opacity-70 ${
              index > 0 ? "border-t border-border" : ""
            }`}
          >
            <View className="w-10 h-10 rounded-card bg-accent/15 items-center justify-center">
              <action.icon size={20} color={accent} />
            </View>
            <View className="flex-1">
              <Text weight="semibold" className="text-body text-text-primary">
                {action.title}
              </Text>
              <Text className="text-caption text-text-secondary mt-0.5">{action.message}</Text>
            </View>
            <ChevronRight size={18} color={getColor("textSecondary", isDark)} />
          </Pressable>
        ))}
      </Card>

      <Text className="text-caption text-text-secondary text-center mt-4">
        Version history works for any item that has been committed at least once.
      </Text>
    </Screen>
  );
}
