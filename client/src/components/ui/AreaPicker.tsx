import {
  ActivityIndicator,
  Pressable,
  useColorScheme,
  View,
} from "react-native";
import Text from "./Text";
import { Area, useArea } from "@/api/area";
import Popup from "./Popup";
import { useEffect, useRef, useState } from "react";
import { projectIcons } from "@/data/icons";
import { ChevronRight } from "lucide-react-native";

export default function AreaPicker({
  onSelect,
}: {
  onSelect: (id: number) => void;
}) {
  const { data, isLoading } = useArea.useAll();
  const [openPopup, setOpenPopup] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const initialized = useRef(false);

  const selectedArea: Area | null =
    data?.find((a) => a.id === selectedId) ?? data?.[0] ?? null;

  useEffect(() => {
    if (!initialized.current && selectedArea?.id !== undefined) {
      initialized.current = true;
      onSelect(selectedArea.id);
    }
  }, [selectedArea, onSelect]);

  const theme = useColorScheme();
  const chevronColor = theme === "dark" ? "#9ca3af" : "#6b7280";

  if (isLoading) return <ActivityIndicator />;
  if (!data?.length || !selectedArea) return null;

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
        {data.map((a) => {
          const Icon = projectIcons.find((i) => i.id === a.icon)?.icon;
          const isSelected = selectedArea.id === a.id;
          return (
            <Pressable
              disabled={isSelected}
              key={a.id}
              onPress={() => {
                setSelectedId(a.id ?? null);
                setOpenPopup(false);
                onSelect(a.id ?? 0);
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
