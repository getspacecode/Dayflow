import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { GitBranch, GitMerge, AlertTriangle } from "lucide-react-native";
import Text from "@/components/ui/Text";
import Input from "@/components/ui/Input";
import {
  Button,
  Card,
  ChangeIcon,
  Dialog,
  Divider,
  EmptyState,
  ErrorBanner,
  Screen,
} from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import {
  clearPendingMerge,
  completePendingMerge,
  getBranch,
  getBranches,
  getPendingMerge,
  previewLocalMerge,
} from "@/vcs/service";
import { clearDraftResolutions } from "@/vcs/mergeDraft";
import { typeLabel } from "@/vcs/format";

const TAKE_LABEL: Record<string, string> = {
  mine: "Keep yours",
  theirs: "Take incoming",
  merged: "Auto-merged",
  unchanged: "No change",
};

export default function VersionControlMerge() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const warning = getColor("warning", isDark);
  const { data, error, loading, reload } = useVcsData(async () => {
    const pending = getPendingMerge();
    const [branches, current] = await Promise.all([getBranches(), getBranch()]);
    return { pending, branches, current };
  });
  const [busy, setBusy] = useState(false);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [cancelVisible, setCancelVisible] = useState(false);

  const preview = async (name: string) => {
    setBusy(true);
    setMergeError(null);
    try {
      await previewLocalMerge(name);
      await reload();
    } catch (err) {
      setMergeError(err instanceof Error ? err.message : "Unable to preview merge.");
    } finally {
      setBusy(false);
    }
  };

  const complete = async () => {
    setBusy(true);
    setMergeError(null);
    try {
      const commit = await completePendingMerge({}, message);
      clearDraftResolutions();
      router.replace({
        pathname: "/(tabs)/profile/version-control/merge-done",
        params: { commitId: commit.id },
      } as any);
    } catch (err) {
      setMergeError(err instanceof Error ? err.message : "Unable to complete merge.");
    } finally {
      setBusy(false);
    }
  };

  const cancelMerge = () => {
    clearPendingMerge();
    clearDraftResolutions();
    router.replace("/(tabs)/profile/version-control" as any);
  };

  const pending = data?.pending ?? null;
  const otherBranches = (data?.branches ?? []).filter((branch) => branch.name !== data?.current);

  return (
    <Screen title="Merge" back>
      <ErrorBanner message={error ?? mergeError} />

      {!pending && data ? (
        <>
          <Text className="text-body text-text-secondary mt-2">
            Choose a branch to merge into{" "}
            <Text weight="semibold" className="text-text-primary">
              {data.current}
            </Text>
            .
          </Text>
          <Card className="px-4 mt-4">
            {otherBranches.length ? (
              otherBranches.map((branch, index) => (
                <View key={branch.name}>
                  {index > 0 ? <Divider /> : null}
                  <Pressable
                    onPress={() => preview(branch.name)}
                    className="flex-row items-center gap-3 py-3.5 active:opacity-70"
                  >
                    <View className="w-10 h-10 rounded-pill bg-accent/15 items-center justify-center">
                      <GitBranch size={20} color={accent} />
                    </View>
                    <View className="flex-1">
                      <Text weight="semibold" className="text-body text-text-primary">
                        {branch.name}
                      </Text>
                      <Text className="text-caption text-text-secondary">
                        Merge into {data.current}
                      </Text>
                    </View>
                    <Text weight="semibold" className="text-caption text-accent">
                      Preview
                    </Text>
                  </Pressable>
                </View>
              ))
            ) : (
              <EmptyState
                title={loading ? "Loading…" : "No other branches"}
                message="Create another branch and make changes there before merging."
              />
            )}
          </Card>
          <Button
            label="Create a branch"
            variant="secondary"
            onPress={() =>
              router.push("/(tabs)/profile/version-control/branches/new" as any)
            }
            className="mt-4"
          />
        </>
      ) : null}

      {pending ? (
        <>
          <Card className="p-4 mt-2">
            <View className="flex-row items-center gap-3">
              <View className="w-11 h-11 rounded-pill bg-accent/15 items-center justify-center">
                <GitMerge size={22} color={accent} />
              </View>
              <View className="flex-1">
                <Text weight="semibold" className="text-body text-text-primary">
                  {pending.source} → {pending.branch}
                </Text>
                <Text className="text-caption text-text-secondary">
                  {pending.plan.changeCount} change{pending.plan.changeCount === 1 ? "" : "s"} ·{" "}
                  {pending.plan.conflicts.length} conflict
                  {pending.plan.conflicts.length === 1 ? "" : "s"}
                </Text>
              </View>
            </View>
          </Card>

          {pending.plan.conflicts.length ? (
            <Card className="p-4 mt-3 flex-row items-start gap-3">
              <AlertTriangle size={20} color={warning} />
              <View className="flex-1">
                <Text weight="semibold" className="text-body text-text-primary">
                  {pending.plan.conflicts.length} conflict
                  {pending.plan.conflicts.length === 1 ? "" : "s"} need attention
                </Text>
                <Text className="text-caption text-text-secondary mt-1">
                  Review each item and choose what to keep before completing the merge.
                </Text>
              </View>
            </Card>
          ) : null}

          <Text weight="semibold" className="text-body text-text-primary mt-5 mb-2">
            Changes in this merge
          </Text>
          <Card className="px-4">
            {pending.plan.entries.filter((entry) => entry.take !== "unchanged").length ? (
              pending.plan.entries
                .filter((entry) => entry.take !== "unchanged")
                .map((entry, index) => (
                  <View key={entry.entityId}>
                    {index > 0 ? <Divider /> : null}
                    <View className="flex-row items-center gap-3 py-3">
                      <ChangeIcon type={entry.entityType} />
                      <View className="flex-1">
                        <Text weight="semibold" className="text-body text-text-primary" numberOfLines={1}>
                          {entry.title}
                        </Text>
                        <Text className="text-caption text-text-secondary">
                          {typeLabel(entry.entityType)} ·{" "}
                          {entry.hasConflict
                            ? "Conflict"
                            : TAKE_LABEL[entry.take] ?? entry.take}
                        </Text>
                      </View>
                      {entry.resultDeleted ? (
                        <Text className="text-caption text-danger">deleted</Text>
                      ) : null}
                    </View>
                  </View>
                ))
            ) : (
              <EmptyState
                title="No differences"
                message="This branch already has all of the incoming changes."
              />
            )}
          </Card>

          {!pending.plan.conflicts.length && pending.plan.entries.some((entry) => entry.take !== "unchanged") ? (
            <View className="mt-5">
              <Text weight="semibold" className="text-body text-text-primary mb-2">
                Merge message
              </Text>
              <Input
                placeholder={`Merge ${pending.source}`}
                value={message}
                onChangeText={setMessage}
                maxLength={200}
              />
              <Button
                label="Complete merge"
                loading={busy}
                onPress={complete}
                className="mt-4"
              />
            </View>
          ) : null}

          {pending.plan.conflicts.length ? (
            <Button
              label="Resolve conflicts"
              onPress={() =>
                router.push("/(tabs)/profile/version-control/conflicts" as any)
              }
              className="mt-5"
            />
          ) : null}

          <Button
            label="Cancel merge"
            variant="danger"
            onPress={() => setCancelVisible(true)}
            className="mt-3"
          />
        </>
      ) : null}

      <Dialog
        visible={cancelVisible}
        title="Cancel this merge?"
        message="Nothing will be changed in your working tree."
        confirmLabel="Cancel merge"
        cancelLabel="Keep preview"
        danger
        onCancel={() => setCancelVisible(false)}
        onConfirm={cancelMerge}
      />
    </Screen>
  );
}
