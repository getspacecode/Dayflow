import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { GitBranch, AlertTriangle } from "lucide-react-native";
import Text from "@/components/ui/Text";
import { Button, Card, ErrorBanner, Screen } from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import { getBranch, getChanges, switchToBranch } from "@/vcs/service";

export default function VersionControlSwitchBranch() {
  const params = useLocalSearchParams<{ name?: string }>();
  const target = typeof params.name === "string" ? params.name : "";
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const warning = getColor("warning", isDark);
  const { data } = useVcsData(async () => {
    const [current, changes] = await Promise.all([getBranch(), getChanges()]);
    return { current, changes };
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await switchToBranch(target);
      router.replace("/(tabs)/profile/version-control" as any);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to switch branches.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Switch branch" back>
      <Card className="p-5 mt-2 items-center">
        <View className="w-14 h-14 rounded-pill bg-accent/15 items-center justify-center">
          <GitBranch size={26} color={accent} />
        </View>
        <Text className="text-caption text-text-secondary mt-3">Switch from</Text>
        <Text weight="semibold" className="text-body text-text-primary">
          {data?.current ?? "current branch"}
        </Text>
        <Text className="text-caption text-text-secondary mt-2">to</Text>
        <Text weight="bold" className="text-h2 text-text-primary">
          {target}
        </Text>
      </Card>

      {data?.changes.length ? (
        <Card className="p-4 mt-4 flex-row items-start gap-3">
          <AlertTriangle size={20} color={warning} />
          <View className="flex-1">
            <Text weight="semibold" className="text-body text-text-primary">
              You have uncommitted changes
            </Text>
            <Text className="text-caption text-text-secondary mt-1">
              Commit or discard them before switching branches. Your local edits are
              shared across branches until committed.
            </Text>
          </View>
        </Card>
      ) : null}

      <ErrorBanner message={error} />
      <Button
        label="Switch branch"
        loading={busy}
        disabled={Boolean(data?.changes.length)}
        onPress={submit}
        className="mt-5"
      />
    </Screen>
  );
}
