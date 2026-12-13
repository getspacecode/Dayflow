import { useState } from "react";
import { Pressable, useColorScheme, View } from "react-native";
import { Check, ChevronRight, Repeat } from "lucide-react-native";
import Text from "./Text";
import Popup from "./Popup";

export type RepeatOption = {
  label: string;
  value: string;
};

export const repeatOptions: RepeatOption[] = [
  { label: "Never", value: "never" },
  { label: "Every day", value: "daily" },
  { label: "Every week", value: "weekly" },
  { label: "Every 2 weeks", value: "biweekly" },
  { label: "Every month", value: "monthly" },
  { label: "Every year", value: "yearly" },
];

export default function RepeatSelector({
  onSelect,
  defaultValue = "never",
}: {
  onSelect: (value: string) => void;
  defaultValue?: string;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<RepeatOption>(
    repeatOptions.find((o) => o.value === defaultValue) ?? repeatOptions[0],
  );
  const theme = useColorScheme();
  const iconColor = theme === "dark" ? "#9ca3af" : "#6b7280";

  return (
    <View>
      <Pressable
        onPress={() => setOpen(true)}
        className="flex-row items-center justify-between active:opacity-60"
      >
        <View className="flex-row items-center gap-3">
          <Repeat size={20} color={iconColor} />
          <Text className="text-text-primary text-body">Repeat</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Text weight="semibold" className="text-text-secondary text-caption">
            {selected.label}
          </Text>
          <ChevronRight size={20} color={iconColor} />
        </View>
      </Pressable>

      <Popup
        className="gap-1"
        visible={open}
        onClose={() => setOpen(false)}
        title="Repeat"
        icon={Repeat}
      >
        {repeatOptions.map((opt) => {
          const isSelected = selected.value === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => {
                setSelected(opt);
                onSelect(opt.value);
                setOpen(false);
              }}
              className={`flex-row p-3 justify-between rounded-md items-center active:bg-border border ${
                isSelected ? "border-accent" : "border-border bg-surface"
              }`}
            >
              <Text>{opt.label}</Text>
              {isSelected && <Check size={18} color="#6366F1" />}
            </Pressable>
          );
        })}
      </Popup>
    </View>
  );
}
