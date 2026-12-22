import { useState } from "react";
import { Pressable, View } from "react-native";
import { Check, ChevronRight, Repeat } from "lucide-react-native";
import Text from "@/components/ui/Text";
import Popup from "@/components/ui/Popup";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";

export type RepeatOption = {
  label: string;
  value: string;
};

export const repeatOptions: RepeatOption[] = [
  { label: "Never", value: "never" },
  { label: "Every day", value: "daily" },
  { label: "Every weekday", value: "weekdays" },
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
  const { isDark } = useTheme();
  const iconColor = getColor("textSecondary", isDark);
  const accent = getColor("accent", isDark);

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
          <Text className="text-text-secondary text-caption">
            {selected.label}
          </Text>
          <ChevronRight size={20} color={iconColor} />
        </View>
      </Pressable>

      <Popup
        visible={open}
        onClose={() => setOpen(false)}
        title="Repeat"
        showClose={false}
      >
        <View>
          {repeatOptions.map((opt, idx) => {
            const isSelected = selected.value === opt.value;
            return (
              <View key={opt.value}>
                <Pressable
                  onPress={() => {
                    setSelected(opt);
                    onSelect(opt.value);
                    setOpen(false);
                  }}
                  className="flex-row py-4 justify-between items-center active:opacity-60"
                >
                  <Text weight={isSelected ? "semibold" : "regular"} className="text-body">
                    {opt.label}
                  </Text>
                  {isSelected && <Check size={18} color={accent} />}
                </Pressable>
                {idx !== repeatOptions.length - 1 && (
                  <View className="h-px bg-border" />
                )}
              </View>
            );
          })}
          <View className="h-px bg-border" />
          <View className="flex-row py-4 items-center justify-between">
            <Text className="text-body text-text-primary">Custom</Text>
            <ChevronRight size={20} color={accent} />
          </View>
        </View>
      </Popup>
    </View>
  );
}
