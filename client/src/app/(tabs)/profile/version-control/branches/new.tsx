import { useState } from "react";
import { router } from "expo-router";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import { Button, ErrorBanner, Screen } from "@/components/vcs/VcsUI";
import { newBranch } from "@/vcs/service";

export default function VersionControlNewBranch() {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter a branch name.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await newBranch(trimmed);
      router.replace("/(tabs)/profile/version-control/branches" as any);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create branch.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="New branch" back>
      <Text className="text-body text-text-secondary mt-2">
        Your current work is carried over. New commits will be saved on this branch.
      </Text>
      <Input
        placeholder="Branch name"
        value={name}
        onChangeText={setName}
        autoFocus
        autoCapitalize="none"
        className="mt-5"
        maxLength={60}
      />
      <ErrorBanner message={error} />
      <Button label="Create branch" loading={busy} onPress={submit} className="mt-5" />
    </Screen>
  );
}
