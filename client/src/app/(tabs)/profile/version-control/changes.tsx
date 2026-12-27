import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import Text from "@/components/ui/Text";
import Input from "@/components/ui/Input";
import {
  Button,
  Card,
  ChangeRow,
  Divider,
  EmptyState,
  ErrorBanner,
  Screen,
} from "@/components/vcs/VcsUI";
import { useVcsData } from "@/vcs/hooks";
import { commit, getChanges } from "@/vcs/service";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "A", label: "New" },
  { key: "M", label: "Edited" },
  { key: "D", label: "Deleted" },
] as const;

export default function VersionControlChanges() {
  const { data: changes, error, loading } = useVcsData(getChanges);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [commitError, setCommitError] = useState<string | null>(null);

  const visible = useMemo(() => {
    const list = changes ?? [];
    return filter === "all" ? list : list.filter((change) => change.status === filter);
  }, [changes, filter]);

  const allSelected = visible.length > 0 && visible.every((change) => selected.has(change.entityId));

  const toggle = (id: string) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (allSelected) {
        visible.forEach((change) => next.delete(change.entityId));
      } else {
        visible.forEach((change) => next.add(change.entityId));
      }
      return next;
    });
  };

  const submit = async () => {
    if (!selected.size) return;
    setBusy(true);
    setCommitError(null);
    try {
      await commit(message, Array.from(selected));
      router.replace("/(tabs)/profile/version-control" as any);
    } catch (err) {
      setCommitError(err instanceof Error ? err.message : "Unable to commit changes.");
    } finally {
      setBusy(false);
    }
  };

  const goDiscard = () => {
    const ids =
      selected.size > 0
        ? Array.from(selected).join(",")
        : (changes ?? []).map((change) => change.entityId).join(",");
    router.push({
      pathname: "/(tabs)/profile/version-control/discard",
      params: { ids },
    } as any);
  };

  return (
    <Screen
      title="Changes"
      back
      right={
        changes?.length ? (
          <Pressable onPress={goDiscard} hitSlop={8} className="px-3 py-2 active:opacity-60">
            <Text weight="semibold" className="text-caption text-danger">
              Discard
            </Text>
          </Pressable>
        ) : undefined
      }
    >
      <View className="flex-row items-center justify-between mt-2">
        <Text className="text-caption text-text-secondary">
          {selected.size} of {changes?.length ?? 0} selected
        </Text>
        {visible.length ? (
          <Pressable onPress={toggleAll} hitSlop={8}>
            <Text weight="semibold" className="text-caption text-accent">
              {allSelected ? "Clear selection" : "Select all"}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View className="flex-row gap-2 mt-3">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              className={`px-3 py-2 rounded-pill border ${
                active ? "bg-accent border-accent" : "bg-surface border-border"
              }`}
            >
              <Text
                weight="medium"
                className={`text-caption ${active ? "text-on-accent" : "text-text-secondary"}`}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ErrorBanner message={error} />

      <Card className="px-4 mt-4">
        {visible.length ? (
          visible.map((change, index) => (
            <View key={change.entityId}>
              {index > 0 ? <Divider /> : null}
              <ChangeRow
                change={change}
                selected={selected.has(change.entityId)}
                onToggle={() => toggle(change.entityId)}
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/profile/version-control/item",
                    params: { id: change.entityId },
                  } as any)
                }
              />
            </View>
          ))
        ) : (
          <EmptyState
            title={loading ? "Loading…" : "No changes here"}
            message="Try another filter or edit some items first."
          />
        )}
      </Card>

      {changes?.length ? (
        <View className="mt-6">
          <Text weight="semibold" className="text-body text-text-primary mb-2">
            Commit message
          </Text>
          <Input
            placeholder="Describe your changes"
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={200}
          />
          <Button
            label={
              selected.size
                ? `Commit ${selected.size} change${selected.size === 1 ? "" : "s"}`
                : "Select changes to commit"
            }
            disabled={!selected.size}
            loading={busy}
            onPress={submit}
            className="mt-4"
          />
          <ErrorBanner message={commitError} />
        </View>
      ) : null}
    </Screen>
  );
}
