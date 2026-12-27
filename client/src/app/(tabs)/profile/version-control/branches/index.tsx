import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { GitBranch, Plus, Trash2 } from "lucide-react-native";
import Text from "@/components/ui/Text";
import { Button, Card, Dialog, ErrorBanner, Screen } from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import { getBranch, getBranches, removeBranch } from "@/vcs/service";
import { shortId } from "@/vcs/format";

export default function VersionControlBranches() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const { data, loading, reload } = useVcsData(async () => {
    const [refs, current] = await Promise.all([getBranches(), getBranch()]);
    return { refs, current };
  });
  const [target, setTarget] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const confirmDelete = async () => {
    if (!target) return;
    setBusy(true);
    setDeleteError(null);
    try {
      await removeBranch(target);
      setTarget(null);
      await reload();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Unable to delete branch.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Branches" back>
      <Text className="text-body text-text-secondary mt-2">
        Branches let you try ideas without changing your main history.
      </Text>
      <ErrorBanner message={deleteError} />

      <Card className="px-4 mt-4">
        {data?.refs.map((branch, index) => {
          const current = branch.name === data.current;
          return (
            <View
              key={branch.name}
              className={`flex-row items-center gap-3 py-3 ${
                index > 0 ? "border-t border-border" : ""
              }`}
            >
              <View className="w-10 h-10 rounded-pill bg-accent/15 items-center justify-center">
                <GitBranch size={20} color={accent} />
              </View>
              <Pressable
                className="flex-1 active:opacity-70"
                onPress={() => {
                  if (current) return;
                  router.push({
                    pathname: "/(tabs)/profile/version-control/branches/switch",
                    params: { name: branch.name },
                  } as any);
                }}
              >
                <View className="flex-row items-center gap-2">
                  <Text weight="semibold" className="text-body text-text-primary">
                    {branch.name}
                  </Text>
                  {current ? (
                    <View className="px-2 py-0.5 rounded-pill bg-accent">
                      <Text className="text-micro text-on-accent" weight="semibold">
                        current
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text className="text-caption text-text-secondary mt-0.5">
                  {branch.commitId ? shortId(branch.commitId) : "No commits yet"}
                </Text>
              </Pressable>
              {!current ? (
                <Pressable
                  onPress={() => {
                    setDeleteError(null);
                    setTarget(branch.name);
                  }}
                  hitSlop={8}
                  className="w-10 h-10 rounded-pill items-center justify-center active:opacity-60"
                >
                  <Trash2 size={18} color={getColor("danger", isDark)} />
                </Pressable>
              ) : null}
            </View>
          );
        })}
        {!data?.refs.length ? (
          <Text className="py-6 text-center text-text-secondary">
            {loading ? "Loading…" : "No branches yet."}
          </Text>
        ) : null}
      </Card>

      <Button
        label="New branch"
        icon={<Plus size={18} color="#FFFFFF" />}
        onPress={() =>
          router.push("/(tabs)/profile/version-control/branches/new" as any)
        }
        className="mt-5"
      />

      <Dialog
        visible={Boolean(target)}
        title={`Delete "${target}"?`}
        message="Commits that are only reachable from this branch may no longer be visible."
        confirmLabel="Delete"
        danger
        loading={busy}
        onCancel={() => setTarget(null)}
        onConfirm={confirmDelete}
      />
    </Screen>
  );
}
