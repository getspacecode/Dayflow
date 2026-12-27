import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import Text from "@/components/ui/Text";
import Input from "@/components/ui/Input";
import { Button, Card, ErrorBanner, Screen } from "@/components/vcs/VcsUI";
import { useVcsData } from "@/vcs/hooks";
import { getPendingMerge } from "@/vcs/service";
import { setDraftResolution } from "@/vcs/mergeDraft";
import type { EntityData } from "@/vcs/core/types";

const LONG_FIELDS = new Set(["content", "description", "body", "notes", "note", "text", "summary"]);
const HIDDEN = new Set(["id", "createdAt", "updatedAt", "deletedAt"]);

function editableFields(mine: EntityData | null, theirs: EntityData | null, base: EntityData | null, field?: string) {
  const keys = new Set<string>();
  for (const data of [mine, theirs, base]) {
    for (const key of Object.keys(data ?? {})) {
      if (HIDDEN.has(key)) continue;
      const value = data?.[key];
      if (typeof value === "string") keys.add(key);
    }
  }
  if (field) keys.add(field);
  for (const preferred of ["title", "name", "content", "description", "notes"]) {
    if (
      [mine, theirs, base].some((data) => typeof data?.[preferred] === "string")
    ) {
      keys.add(preferred);
    }
  }
  return Array.from(keys).sort((a, b) => {
    if (a === field) return -1;
    if (b === field) return 1;
    const order = ["title", "name", "content", "description", "notes"];
    return order.indexOf(a) - order.indexOf(b);
  });
}

export default function VersionControlConflictEdit() {
  const params = useLocalSearchParams<{ entityId?: string }>();
  const entityId = typeof params.entityId === "string" ? params.entityId : "";
  const { data, error, loading } = useVcsData(async () => {
    const pending = getPendingMerge();
    const conflict = pending?.plan.conflicts.find((item) => item.entityId === entityId) ?? null;
    if (!conflict) throw new Error("Conflict not found.");
    return { conflict };
  });
  const [values, setValues] = useState<Record<string, string> | null>(null);

  const base = data?.conflict.mine ?? data?.conflict.theirs ?? data?.conflict.base ?? {};
  const keys = data ? editableFields(data.conflict.mine, data.conflict.theirs, data.conflict.base, data.conflict.field) : [];
  const currentValues = values ?? Object.fromEntries(keys.map((key) => [key, String(base[key] ?? "")]));

  const save = () => {
    if (!data) return;
    setDraftResolution(entityId, {
      data: {
        ...base,
        ...currentValues,
        id: entityId,
        updatedAt: new Date().toISOString(),
        deletedAt: null,
      },
      deleted: false,
    });
    router.back();
  };

  return (
    <Screen title="Edit merged result" back>
      <ErrorBanner message={error} />
      {data ? (
        <>
          <Card className="p-4 mt-2">
            <Text weight="semibold" className="text-body text-text-primary">
              {data.conflict.title}
            </Text>
            <Text className="text-caption text-text-secondary mt-1">
              {data.conflict.field
                ? `Edit the "${data.conflict.field}" field. Your version becomes the merged result.`
                : "Edit the fields you want to keep. Your version becomes the merged result."}
            </Text>
          </Card>

          <View className="mt-4 gap-4">
            {keys.map((key) => (
              <View key={key}>
                <Text weight="semibold" className="text-caption text-text-primary mb-2">
                  {key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}
                </Text>
                <Input
                  value={currentValues[key] ?? ""}
                  onChangeText={(value) => setValues({ ...currentValues, [key]: value })}
                  multiline={LONG_FIELDS.has(key)}
                  placeholder={`Enter ${key}`}
                />
              </View>
            ))}
          </View>

          <Button label="Save merged result" onPress={save} className="mt-6" />
        </>
      ) : (
        <Text className="mt-6 text-center text-text-secondary">
          {loading ? "Loading…" : "Unable to load this conflict."}
        </Text>
      )}
    </Screen>
  );
}
