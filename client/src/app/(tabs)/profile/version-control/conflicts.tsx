import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { AlertTriangle, Pencil } from "lucide-react-native";
import Text from "@/components/ui/Text";
import {
  Button,
  Card,
  ChangeIcon,
  ErrorBanner,
  Screen,
} from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import { completePendingMerge, getPendingMerge } from "@/vcs/service";
import {
  clearDraftResolutions,
  getDraftResolutions,
  setDraftResolution,
} from "@/vcs/mergeDraft";
import type { MergeResolution } from "@/vcs/core/engine";
import { typeLabel } from "@/vcs/format";

export function conflictSummary(conflict: {
  kind: "edit" | "delete";
  field?: string;
  mineDeleted: boolean;
  theirsDeleted: boolean;
}) {
  if (conflict.kind === "delete") {
    return conflict.mineDeleted
      ? "You deleted this item, while the incoming branch edited it."
      : "The incoming branch deleted this item, while you edited it.";
  }
  return conflict.field
    ? `Both sides changed the "${conflict.field}" field.`
    : "Both sides changed this item.";
}

export default function VersionControlConflicts() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const warning = getColor("warning", isDark);
  const { data, error, loading, setData } = useVcsData(async () => {
    const pending = getPendingMerge();
    return { pending, drafts: getDraftResolutions() };
  });
  const [busy, setBusy] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);
  const resolutions: Record<string, MergeResolution> = data?.drafts ?? {};

  const choose = (entityId: string, resolution: MergeResolution) => {
    setDraftResolution(entityId, resolution);
    setData((previous) =>
      previous ? { ...previous, drafts: getDraftResolutions() } : previous,
    );
  };

  const unresolved = data?.pending
    ? data.pending.plan.conflicts.filter((conflict) => !resolutions[conflict.entityId]).length
    : 0;

  const complete = async () => {
    setBusy(true);
    setCompleteError(null);
    try {
      const commit = await completePendingMerge(resolutions);
      clearDraftResolutions();
      router.replace({
        pathname: "/(tabs)/profile/version-control/merge-done",
        params: { commitId: commit.id },
      } as any);
    } catch (err) {
      setCompleteError(err instanceof Error ? err.message : "Unable to complete merge.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Resolve conflicts" back>
      <ErrorBanner message={error ?? completeError} />
      {data?.pending ? (
        <>
          <Card className="p-4 mt-2 flex-row items-start gap-3">
            <AlertTriangle size={20} color={warning} />
            <View className="flex-1">
              <Text weight="semibold" className="text-body text-text-primary">
                Resolve {data.pending.plan.conflicts.length} conflict
                {data.pending.plan.conflicts.length === 1 ? "" : "s"}
              </Text>
              <Text className="text-caption text-text-secondary mt-1">
                Choose yours or the incoming version for each item. For text changes, you
                can also edit the merged result.
              </Text>
            </View>
          </Card>

          {data.pending.plan.conflicts.map((conflict, index) => {
            const resolution = resolutions[conflict.entityId];
            const selected = resolution?.data
              ? "edit"
              : resolution?.strategy === "theirs"
                ? "theirs"
                : resolution?.strategy === "mine"
                  ? "mine"
                  : null;
            const mineLabel = conflict.mineDeleted ? "Keep deleted" : "Keep mine";
            const theirsLabel = conflict.theirsDeleted ? "Delete item" : "Use theirs";
            return (
              <Card key={conflict.entityId} className="p-4 mt-3">
                <View className="flex-row items-center gap-3">
                  <ChangeIcon type={conflict.entityType} />
                  <View className="flex-1">
                    <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
                      {conflict.title}
                    </Text>
                    <Text className="text-caption text-text-secondary">
                      {typeLabel(conflict.entityType)} · {conflict.kind === "delete" ? "delete conflict" : conflict.field ? `field: ${conflict.field}` : "edit conflict"}
                      {conflict.mineDeleted || conflict.theirsDeleted
                        ? ` · ${conflict.mineDeleted ? "you deleted" : "they deleted"}`
                        : ""}
                    </Text>
                  </View>
                </View>
                <Text className="text-caption text-text-secondary mt-2">
                  {conflictSummary(conflict)}
                </Text>

                {conflict.field && conflict.kind === "edit" ? (
                  <View className="mt-3 gap-2">
                    <View className="p-2.5 rounded-card bg-surface border border-border">
                      <Text className="text-micro text-text-secondary">Mine</Text>
                      <Text className="text-caption text-text-primary mt-0.5" numberOfLines={3}>
                        {String(conflict.mine?.[conflict.field] ?? "—")}
                      </Text>
                    </View>
                    <View className="p-2.5 rounded-card bg-surface border border-border">
                      <Text className="text-micro text-text-secondary">Theirs</Text>
                      <Text className="text-caption text-text-primary mt-0.5" numberOfLines={3}>
                        {String(conflict.theirs?.[conflict.field] ?? "—")}
                      </Text>
                    </View>
                  </View>
                ) : null}

                <View className="flex-row gap-2 mt-4">
                  <Pressable
                    onPress={() => choose(conflict.entityId, { strategy: "mine" })}
                    className={`flex-1 py-2.5 rounded-card border items-center ${
                      selected === "mine"
                        ? "bg-accent border-accent"
                        : "bg-surface border-border"
                    }`}
                  >
                    <Text
                      weight="semibold"
                      className={`text-caption ${selected === "mine" ? "text-on-accent" : "text-text-primary"}`}
                    >
                      {mineLabel}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => choose(conflict.entityId, { strategy: "theirs" })}
                    className={`flex-1 py-2.5 rounded-card border items-center ${
                      selected === "theirs"
                        ? "bg-accent border-accent"
                        : "bg-surface border-border"
                    }`}
                  >
                    <Text
                      weight="semibold"
                      className={`text-caption ${selected === "theirs" ? "text-on-accent" : "text-text-primary"}`}
                    >
                      {theirsLabel}
                    </Text>
                  </Pressable>
                </View>

                {conflict.kind === "edit" && conflict.field ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/(tabs)/profile/version-control/conflict-edit",
                        params: { entityId: conflict.entityId },
                      } as any)
                    }
                    className="flex-row items-center justify-center gap-2 mt-3 py-2 active:opacity-70"
                  >
                    <Pencil size={16} color={accent} />
                    <Text weight="semibold" className="text-caption text-accent">
                      {selected === "edit" ? "Edit merged result again" : "Edit merged result"}
                    </Text>
                  </Pressable>
                ) : null}

                {selected === "edit" ? (
                  <View className="mt-2 flex-row items-center gap-2">
                    <View className="flex-1 h-px bg-border" />
                    <Text className="text-micro text-success">Custom resolution saved</Text>
                  </View>
                ) : null}
              </Card>
            );
          })}

          <Button
            label={
              unresolved
                ? `Resolve ${unresolved} remaining conflict${unresolved === 1 ? "" : "s"}`
                : "Complete merge"
            }
            disabled={unresolved > 0}
            loading={busy}
            onPress={complete}
            className="mt-5"
          />
          <Pressable
            onPress={() => {
              clearDraftResolutions();
              router.back();
            }}
            className="py-4 items-center"
          >
            <Text className="text-caption text-text-secondary">Back to merge preview</Text>
          </Pressable>
        </>
      ) : (
        <Card className="mt-4">
          <Text className="p-6 text-center text-text-secondary">
            {loading ? "Loading…" : "No merge is in progress."}
          </Text>
        </Card>
      )}
    </Screen>
  );
}
