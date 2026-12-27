import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import Text from "@/components/ui/Text";
import { Card, EmptyState, ErrorBanner, Screen } from "@/components/vcs/VcsUI";
import { useVcsData } from "@/vcs/hooks";
import { dataOfVersion, store } from "@/vcs/service";
import { typeLabel } from "@/vcs/format";
import { parseData } from "@/vcs/core/entity";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";

function show(value: unknown) {
  if (value === undefined || value === null) return "—";
  if (typeof value === "string") return value || '""';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export default function VersionControlDiff() {
  const params = useLocalSearchParams<{ versionId?: string }>();
  const versionId = typeof params.versionId === "string" ? params.versionId : "";
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const { data, error, loading } = useVcsData(async () => {
    if (!versionId) throw new Error("Version not found.");
    const version = await store.getVersion(versionId);
    if (!version) throw new Error("Version not found.");
    const parent = version.parentId ? await store.getVersion(version.parentId) : null;
    const before = dataOfVersion(parent);
    const after = parseData(version.data);
    const keys = Array.from(new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]));
    const fields = keys
      .filter((key) => !["updatedAt"].includes(key))
      .filter((key) => JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key]))
      .map((key) => ({ key, before: before?.[key], after: after?.[key] }));
    return { version, parent, fields };
  });

  return (
    <Screen title="Version Diff" back>
      <ErrorBanner message={error} />
      {data ? (
        <>
          <Card className="p-4 mt-2">
            <Text weight="semibold" className="text-body text-text-primary">
              {typeLabel(data.version.type)}
              {data.version.deleted ? " · deleted" : ""}
            </Text>
            <Text className="text-caption text-text-secondary mt-1">
              {data.parent ? "Compared with the previous version" : "Initial version"}
            </Text>
          </Card>

          {data.fields.length ? (
            data.fields.map((field) => (
              <Card key={field.key} className="p-4 mt-3">
                <Text weight="semibold" className="text-body text-text-primary">
                  {field.key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}
                </Text>
                <View className="mt-3 gap-3">
                  <View className="p-3 rounded-card bg-danger/10 border border-danger/30">
                    <Text className="text-caption text-danger mb-1">Before</Text>
                    <Text className="text-caption text-text-primary">{show(field.before)}</Text>
                  </View>
                  <View
                    className="p-3 rounded-card border"
                    style={{
                      borderColor: `${accent}55`,
                      backgroundColor: `${accent}14`,
                    }}
                  >
                    <Text className="text-caption mb-1" style={{ color: accent }}>
                      After
                    </Text>
                    <Text className="text-caption text-text-primary">{show(field.after)}</Text>
                  </View>
                </View>
              </Card>
            ))
          ) : (
            <Card className="mt-4">
              <EmptyState
                title={loading ? "Loading…" : "No visible field changes"}
                message="Only timestamps or internal fields changed."
              />
            </Card>
          )}
        </>
      ) : null}
    </Screen>
  );
}
