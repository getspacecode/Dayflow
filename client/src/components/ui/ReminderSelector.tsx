import { useState } from "react";
import { Pressable, useColorScheme, View } from "react-native";
import { Bell, Check, ChevronRight } from "lucide-react-native";
import Text from "./Text";
import Popup from "./Popup";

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
  const theme = useColorScheme();
  const iconColor = theme === "dark" ? "#9ca3af" : "#6b7280";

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
        title="Reminder"
        icon={Bell}
      >
        {reminderOptions.map((opt) => {
          const isSelected = selected.value === opt.value;
          return (
            <Pressable
              key={String(opt.value)}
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
