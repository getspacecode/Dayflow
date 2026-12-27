import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { GitCommitHorizontal, Cloud, History, GitMerge } from "lucide-react-native";
import Text from "@/components/ui/Text";
import { Button, Card, ErrorBanner, Screen } from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { commitEverything, getChanges, markIntroCompleted } from "@/vcs/service";
import { useVcsData } from "@/vcs/hooks";

const FEATURES = [
  {
    icon: GitCommitHorizontal,
    title: "Snapshot your day",
    message: "Commit changes whenever you reach a milestone you might want back.",
  },
  {
    icon: History,
    title: "Restore anything",
    message: "Every item keeps its history, so you can bring back an earlier version.",
  },
  {
    icon: GitMerge,
    title: "Work on branches",
    message: "Explore changes on a separate branch and merge them back when ready.",
  },
  {
    icon: Cloud,
    title: "Sync when you choose",
    message: "Your data stays on this device until you connect a cloud workspace.",
  },
];

export default function VersionControlIntro() {
  const { isDark } = useTheme();
  const { data: changes, error, loading } = useVcsData(getChanges);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const finish = async () => {
    await markIntroCompleted();
    router.replace("/(tabs)/profile/version-control" as any);
  };

  const createFirst = async () => {
    setBusy(true);
    setActionError(null);
    try {
      if (changes?.length) await commitEverything("First version");
      await finish();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to create the first version.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Version Control" back>
      <Card className="p-6 mt-2">
        <View className="w-16 h-16 rounded-sheet bg-accent/15 items-center justify-center self-center">
          <History size={30} color={getColor("accent", isDark)} />
        </View>
        <Text weight="bold" className="text-h1 text-text-primary text-center mt-4">
          A safety net for your work
        </Text>
        <Text className="text-body text-text-secondary text-center mt-2">
          Version control keeps local snapshots of your tasks, notes, events and more.
          Nothing leaves this device unless you connect cloud sync.
        </Text>
      </Card>

      <View className="mt-5 gap-3">
        {FEATURES.map((feature) => (
          <Card key={feature.title} className="p-4 flex-row items-start gap-3">
            <View className="w-10 h-10 rounded-card bg-accent/15 items-center justify-center">
              <feature.icon size={20} color={getColor("accent", isDark)} />
            </View>
            <View className="flex-1">
              <Text weight="semibold" className="text-body text-text-primary">
                {feature.title}
              </Text>
              <Text className="text-caption text-text-secondary mt-1">
                {feature.message}
              </Text>
            </View>
          </Card>
        ))}
      </View>

      <ErrorBanner message={actionError ?? error} />

      <Button
        label={changes?.length ? "Create my first version" : "Get started"}
        loading={busy || loading}
        onPress={createFirst}
        className="mt-6"
      />
      <Button
        label="Set up cloud sync"
        variant="secondary"
        onPress={() =>
          router.push("/(tabs)/profile/version-control/sign-in" as any)
        }
        className="mt-3"
      />
      <Button
        label="Not now"
        variant="ghost"
        onPress={finish}
        className="mt-2"
      />
      {changes?.length ? (
        <Text className="text-caption text-text-secondary text-center mt-3">
          {changes.length} uncommitted change{changes.length === 1 ? "" : "s"} will be included.
        </Text>
      ) : null}
    </Screen>
  );
}
