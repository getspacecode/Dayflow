import { useMemo, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AlertTriangle } from "lucide-react-native";
import Text from "@/components/ui/Text";
import {
  Button,
  Card,
  ChangeRow,
  Divider,
  EmptyState,
  ErrorBanner,
  Screen,
} from "@/components/vcs/VcsUI";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { useVcsData } from "@/vcs/hooks";
import { discard, getChanges } from "@/vcs/service";

export default function VersionControlDiscard() {
  const params = useLocalSearchParams<{ ids?: string }>();
  const requestedIds = useMemo(() => {
    if (typeof params.ids !== "string" || !params.ids) return null;
    return new Set(params.ids.split(",").filter(Boolean));
  }, [params.ids]);
  const { data: changes, error, loading } = useVcsData(getChanges);
  const visible = useMemo(
    () =>
      (changes ?? []).filter((change) =>
        requestedIds ? requestedIds.has(change.entityId) : true,
      ),
    [changes, requestedIds],
  );
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [discardError, setDiscardError] = useState<string | null>(null);
  const { isDark } = useTheme();
  const warning = getColor("warning", isDark);

  const currentSelected = useMemo(() => {
    if (selected) return selected;
    return new Set(visible.map((change) => change.entityId));
  }, [selected, visible]);

  const toggle = (id: string) => {
    const next = new Set(currentSelected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const submit = async () => {
    if (!currentSelected.size) return;
    setBusy(true);
    setDiscardError(null);
    try {
      await discard(Array.from(currentSelected));
      router.replace("/(tabs)/profile/version-control" as any);
    } catch (err) {
      setDiscardError(err instanceof Error ? err.message : "Unable to discard changes.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Discard changes" back>
      <Card className="p-4 mt-2 flex-row items-start gap-3">
        <AlertTriangle size={20} color={warning} />
        <View className="flex-1">
          <Text weight="semibold" className="text-body text-text-primary">
            This cannot be undone
          </Text>
          <Text className="text-caption text-text-secondary mt-1">
            Discarded edits are replaced by the last committed versions. New items that
            were never committed will be removed.
          </Text>
        </View>
      </Card>

      <ErrorBanner message={error ?? discardError} />

      <Card className="px-4 mt-4">
        {visible.length ? (
          visible.map((change, index) => (
            <View key={change.entityId}>
              {index > 0 ? <Divider /> : null}
              <ChangeRow
                change={change}
                selected={currentSelected.has(change.entityId)}
                onToggle={() => toggle(change.entityId)}
              />
            </View>
          ))
        ) : (
          <EmptyState
            title={loading ? "Loading…" : "Nothing to discard"}
            message="These items no longer have uncommitted changes."
          />
        )}
      </Card>

      <Button
        label={
          currentSelected.size
            ? `Discard ${currentSelected.size} change${currentSelected.size === 1 ? "" : "s"}`
            : "Select changes to discard"
        }
        variant="danger"
        disabled={!currentSelected.size}
        loading={busy}
        onPress={submit}
        className="mt-5"
      />
    </Screen>
  );
}
