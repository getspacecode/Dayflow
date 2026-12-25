import {
  ActivityIndicator,
  Pressable,
  View,
} from "react-native";
import Text from "@/components/ui/Text";
import { Area } from "@/api/area";
import Popup from "@/components/ui/Popup";
import { useEffect, useRef, useState } from "react";
import { gql, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { projectIcons } from "@/data/icons";
import { Check, ChevronRight, Layers } from "lucide-react-native";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";

const AreasOptionsQuery = gql`
  query AreaOptions {
    areas {
      id
      name
      color
      icon
    }
  }
`;

type AreaOptionsData = { areas: Area[] };

export default function AreaPicker({
  onSelect,
  emptyText = "No areas yet — create an area first.",
  defaultValue,
  autoSelectFirst = true,
  allowNone = false,
}: {
  onSelect: (id: string | null) => void;
  emptyText?: string;
  defaultValue?: string | null;
  autoSelectFirst?: boolean;
  allowNone?: boolean;
}) {
  const [{ data, fetching, error }, reexecute] = useQuery<AreaOptionsData>({
    query: AreasOptionsQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);
  const areas = data?.areas;
  const [openPopup, setOpenPopup] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(
    defaultValue ?? null,
  );
  const initialized = useRef(false);
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const accent = getColor("accent", isDark);

  const selectedArea: Area | null = selectedId
    ? (areas?.find((area) => area.id === selectedId) ?? null)
    : autoSelectFirst
      ? (areas?.[0] ?? null)
      : null;

  useEffect(() => {
    if (initialized.current || !areas) return;
    initialized.current = true;
    onSelect(selectedArea?.id ?? null);
  }, [areas, selectedArea, onSelect]);

  if (fetching && !areas) return <ActivityIndicator />;
  if (error && !areas) {
    return (
      <Pressable
        onPress={() => reexecute({ requestPolicy: "network-only" })}
        className="active:opacity-60"
      >
        <Text className="text-danger text-caption">
          Could not load areas. Tap to retry.
        </Text>
      </Pressable>
    );
  }
  if (!areas?.length)
    return <Text className="text-text-secondary text-body">{emptyText}</Text>;

  return (
    <View>
      <Pressable
        onPress={() => setOpenPopup(true)}
        className="flex-row items-center justify-between active:opacity-60"
      >
        <View className="flex-row gap-3 items-center">
          <Layers size={20} color={secondary} />
          <Text className="text-text-primary text-body">Area</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Text className="text-text-secondary text-caption">
            {selectedArea?.name ?? "No area"}
          </Text>
          <ChevronRight size={20} color={secondary} />
        </View>
      </Pressable>
      <Popup
        visible={openPopup}
        onClose={() => setOpenPopup(false)}
        title="Area"
      >
        <View>
          {allowNone ? (
            <>
              <Pressable
                onPress={() => {
                  setSelectedId(null);
                  setOpenPopup(false);
                  onSelect(null);
                }}
                className="flex-row py-4 justify-between items-center active:opacity-60"
              >
                <View className="flex-row gap-3 items-center">
                  <View className="w-3 h-3 rounded-indicator bg-border" />
                  <Text className="text-body text-text-primary">No area</Text>
                </View>
                {selectedArea === null && <Check size={18} color={accent} />}
              </Pressable>
              <View className="h-px bg-border" />
            </>
          ) : null}
          {areas.map((a, idx) => {
            const Icon = projectIcons.find((i) => i.id === a.icon)?.icon;
            const isSelected = selectedArea?.id === a.id;
            return (
              <View key={a.id}>
                <Pressable
                  onPress={() => {
                    setSelectedId(a.id ?? null);
                    setOpenPopup(false);
                    if (a.id) onSelect(a.id);
                  }}
                  className="flex-row py-4 justify-between items-center active:opacity-60"
                >
                  <View className="flex-row gap-3 items-center">
                    {Icon && <Icon size={20} color={a.color} />}
                    <Text className="text-body text-text-primary">{a.name}</Text>
                  </View>
                  {isSelected && <Check size={18} color={accent} />}
                </Pressable>
                {idx !== areas.length - 1 && (
                  <View className="h-px bg-border" />
                )}
              </View>
            );
          })}
        </View>
      </Popup>
    </View>
  );
}
