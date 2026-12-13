import {
  ActivityIndicator,
  Pressable,
  useColorScheme,
  View,
} from "react-native";
import Text from "./Text";
import { Area } from "@/api/area";
import Popup from "./Popup";
import { useEffect, useRef, useState } from "react";
import { gql, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { projectIcons } from "@/data/icons";
import { ChevronRight } from "lucide-react-native";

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
}: {
  onSelect: (id: string) => void;
  emptyText?: string;
}) {
  const [{ data, fetching }, reexecute] = useQuery<AreaOptionsData>({
    query: AreasOptionsQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);
  const areas = data?.areas;
  const [openPopup, setOpenPopup] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const initialized = useRef(false);

  const selectedArea: Area | null =
    areas?.find((a) => a.id === selectedId) ?? areas?.[0] ?? null;

  useEffect(() => {
    if (!initialized.current && selectedArea?.id !== undefined) {
      initialized.current = true;
      onSelect(selectedArea.id);
    }
  }, [selectedArea, onSelect]);

  const theme = useColorScheme();
  const chevronColor = theme === "dark" ? "#9ca3af" : "#6b7280";

  if (fetching && !areas) return <ActivityIndicator />;
  if (!areas?.length || !selectedArea)
    return (
      <Text className="text-text-secondary text-body">{emptyText}</Text>
    );

  const SelectedAreaIcon = projectIcons.find(
    (i) => i.id === selectedArea.icon,
  )?.icon;

  return (
    <View>
      <Pressable
        onPress={() => setOpenPopup(true)}
        className="flex-row justify-between"
      >
        <View className="flex-row gap-3 items-center">
          {SelectedAreaIcon && (
            <SelectedAreaIcon size={20} color={selectedArea.color} />
          )}
          <Text>{selectedArea.name}</Text>
        </View>
        <ChevronRight size={20} color={chevronColor} />
      </Pressable>
      <Popup
        className="gap-2"
        visible={openPopup}
        onClose={() => setOpenPopup(false)}
        title="Area"
      >
        {areas.map((a) => {
          const Icon = projectIcons.find((i) => i.id === a.icon)?.icon;
          const isSelected = selectedArea.id === a.id;
          return (
            <Pressable
              disabled={isSelected}
              key={a.id}
              onPress={() => {
                setSelectedId(a.id ?? null);
                setOpenPopup(false);
                if (a.id) onSelect(a.id);
              }}
              className={`flex-row p-3 justify-between rounded-md items-center active:bg-border border ${isSelected ? "border-accent" : "border-border bg-surface"}`}
            >
              <View className="flex-row gap-2">
                {Icon && <Icon size={25} color={a.color} />}
                <Text>{a.name}</Text>
              </View>
              <ChevronRight size={25} color={chevronColor} />
            </Pressable>
          );
        })}
      </Popup>
    </View>
  );
}
