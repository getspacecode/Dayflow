import { useState } from "react";
import { Pressable, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Clock, History, RotateCcw, CloudUpload } from "lucide-react-native";
import Text from "@/components/ui/Text";
import {
  Card,
  ChangeIcon,
  Dialog,
  Divider,
  EmptyState,
  ErrorBanner,
  Screen,
  SuccessBanner,
} from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import {
  getEntityData,
  getItemHistory,
  restoreItemVersion,
} from "@/vcs/service";
import { formatDateTime, relativeTime, shortId, typeLabel } from "@/vcs/format";
import { parseData } from "@/vcs/core/entity";

export default function VersionControlItemHistory() {
  const params = useLocalSearchParams<{ id?: string }>();
  const entityId = typeof params.id === "string" ? params.id : "";
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const { data, error, loading, reload } = useVcsData(async () => {
    if (!entityId) throw new Error("Item not found.");
    const [rows, current] = await Promise.all([
      getItemHistory(entityId),
      getEntityData(entityId),
    ]);
    return { rows, current };
  });
  const [target, setTarget] = useState<{ id: string; label: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restored, setRestored] = useState<string | null>(null);

  const latest = data?.rows[0];
  const latestData = latest ? parseData(latest.version.data) : data?.current ?? null;
  const type = latest?.version.type ?? (latestData ? "notes" : "notes");
  const title =
    (data?.current?.title as string) ||
    (data?.current?.name as string) ||
    (latestData?.title as string) ||
    (latestData?.name as string) ||
    typeLabel(type);

  const confirmRestore = async () => {
    if (!target) return;
    setBusy(true);
    setRestoreError(null);
    try {
      await restoreItemVersion(target.id);
      setRestored(`Restored "${target.label}" as an uncommitted change.`);
      setTarget(null);
      await reload();
    } catch (err) {
      setRestoreError(err instanceof Error ? err.message : "Unable to restore this version.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Item history" back>
      <ErrorBanner message={error ?? restoreError} />
      <SuccessBanner message={restored} />

      {data ? (
        <>
          <Card className="p-4 mt-2">
            <View className="flex-row items-center gap-3">
              <ChangeIcon type={type} />
              <View className="flex-1">
                <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
                  {title}
                </Text>
                <Text className="text-caption text-text-secondary">
                  {typeLabel(type)} · {data.rows.length} saved version
                  {data.rows.length === 1 ? "" : "s"}
                </Text>
              </View>
            </View>
            <View className="flex-row gap-2 mt-4">
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/profile/version-control/push-item",
                    params: { id: entityId },
                  } as any)
                }
                className="flex-1 flex-row items-center justify-center gap-2 py-2.5 rounded-card border border-border bg-surface active:opacity-70"
              >
                <CloudUpload size={16} color={accent} />
                <Text weight="semibold" className="text-caption text-text-primary">
                  Push item
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/profile/version-control/item-menu",
                    params: { id: entityId, type },
                  } as any)
                }
                className="flex-1 flex-row items-center justify-center gap-2 py-2.5 rounded-card border border-border bg-surface active:opacity-70"
              >
                <History size={16} color={accent} />
                <Text weight="semibold" className="text-caption text-text-primary">
                  More actions
                </Text>
              </Pressable>
            </View>
          </Card>

          <Text weight="semibold" className="text-body text-text-primary mt-5 mb-2">
            Versions
          </Text>
          <Card className="px-4">
            {data.rows.length ? (
              data.rows.map(({ version, commit }, index) => {
                const parsed = parseData(version.data) ?? {};
                const versionLabel =
                  (parsed.title as string) ||
                  (parsed.name as string) ||
                  typeLabel(version.type);
                const isCurrent = index === 0 && !version.deleted;
                return (
                  <View key={version.id}>
                    {index > 0 ? <Divider /> : null}
                    <View className="py-3">
                      <View className="flex-row items-center gap-3">
                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: "/(tabs)/profile/version-control/diff",
                              params: { versionId: version.id },
                            } as any)
                          }
                          className="flex-row items-center gap-3 flex-1 active:opacity-70"
                        >
                          <View className="w-10 h-10 rounded-pill bg-accent/15 items-center justify-center">
                            <Clock size={18} color={accent} />
                          </View>
                          <View className="flex-1">
                            <Text
                              weight="semibold"
                              className={`text-body ${version.deleted ? "text-danger line-through" : "text-text-primary"}`}
                              numberOfLines={1}
                            >
                              {version.deleted ? "Deleted" : versionLabel}
                            </Text>
                            <Text className="text-caption text-text-secondary mt-0.5">
                              {commit?.message ?? "Unknown commit"} ·{" "}
                              {commit ? relativeTime(commit.createdAt) : shortId(version.id)}
                            </Text>
                            {commit ? (
                              <Text className="text-micro text-text-secondary mt-0.5">
                                {formatDateTime(commit.createdAt)}
                                {isCurrent ? " · current" : ""}
                              </Text>
                            ) : null}
                          </View>
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            setRestoreError(null);
                            setRestored(null);
                            setTarget({ id: version.id, label: version.deleted ? "deleted state" : versionLabel });
                          }}
                          className="flex-row items-center gap-1 px-2.5 py-2 rounded-chip border border-border active:opacity-70"
                        >
                          <RotateCcw size={14} color={getColor("accent", isDark)} />
                          <Text weight="semibold" className="text-caption text-accent">
                            Restore
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })
            ) : (
              <EmptyState
                title={loading ? "Loading…" : "No saved versions yet"}
                message="Commit this item's changes to create its first version."
              />
            )}
          </Card>
        </>
      ) : !error ? (
        <Text className="mt-6 text-center text-text-secondary">Loading…</Text>
      ) : null}

      <Dialog
        visible={Boolean(target)}
        title="Restore this version?"
        message="This brings the old content back as an uncommitted change. Your existing history is kept and nothing is rewritten."
        confirmLabel="Restore"
        loading={busy}
        onCancel={() => setTarget(null)}
        onConfirm={confirmRestore}
      />
    </Screen>
  );
}
