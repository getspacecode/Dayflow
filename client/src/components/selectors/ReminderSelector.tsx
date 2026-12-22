import { useState } from "react";
import { Pressable, View } from "react-native";
import { Bell, Check, ChevronRight } from "lucide-react-native";
import Text from "@/components/ui/Text";
import Popup from "@/components/ui/Popup";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";

export type ReminderOption = {
  label: string;
  value: number | null;
};

export const reminderOptions: ReminderOption[] = [
  { label: "None", value: null },
  { label: "At time of task", value: 0 },
  { label: "5 minutes before", value: 5 },
  { label: "10 minutes before", value: 10 },
  { label: "15 minutes before", value: 15 },
  { label: "30 minutes before", value: 30 },
  { label: "1 hour before", value: 60 },
  { label: "2 hours before", value: 120 },
  { label: "1 day before", value: 1440 },
];

export default function ReminderSelector({
  onSelect,
  defaultValue = null,
}: {
  onSelect: (minutes: number | null) => void;
  defaultValue?: number | null;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<ReminderOption>(
    reminderOptions.find((o) => o.value === defaultValue) ?? reminderOptions[0],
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
          <Bell size={20} color={iconColor} />
          <Text className="text-text-primary text-body">Reminder</Text>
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
        title="Remind me"
        actionLabel="Done"
        onAction={() => setOpen(false)}
      >
        <View>
          {reminderOptions.map((opt, idx) => {
            const isSelected = selected.value === opt.value;
            return (
              <View key={String(opt.value)}>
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
                  <View
                    className={`w-6 h-6 rounded-pill items-center justify-center ${
                      isSelected
                        ? "bg-accent"
                        : "border-2"
                    }`}
                    style={
                      isSelected ? undefined : { borderColor: iconColor }
                    }
                  >
                    {isSelected && <Check size={14} color="#FFFFFF" />}
                  </View>
                </Pressable>
                {idx !== reminderOptions.length - 1 && (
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
