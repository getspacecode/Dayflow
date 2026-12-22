import { useState } from "react";
import { Pressable, View } from "react-native";
import { ChevronRight, Clock, type LucideIcon } from "lucide-react-native";
import Text from "@/components/ui/Text";
import Popup from "@/components/ui/Popup";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import TimeWheel from "./TimeWheel";

function nearestMinute(minute: number) {
  return Math.min(55, Math.max(0, Math.round(minute / 5) * 5));
}

export function TimePickerPopup({
  visible,
  hour,
  minute,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  hour: number;
  minute: number;
  onClose: () => void;
  onConfirm: (hour: number, minute: number) => void;
}) {
  const initialMinute = nearestMinute(minute);
  const [draftHour, setDraftHour] = useState(hour);
  const [draftMinute, setDraftMinute] = useState(initialMinute);

  return (
    <Popup
      visible={visible}
      onClose={onClose}
      title="Time"
      actionLabel="Done"
      onAction={() => {
        onConfirm(draftHour, draftMinute);
        onClose();
      }}
    >
      <View className="pt-1">
        <TimeWheel
          hour={draftHour}
          minute={draftMinute}
          onChange={(nextHour, nextMinute) => {
            setDraftHour(nextHour);
            setDraftMinute(nextMinute);
          }}
        />
      </View>
    </Popup>
  );
}

export default function TimePicker({
  date,
  onTimeChange,
  label = "Time",
  icon: Icon = Clock,
}: {
  date: Date;
  onTimeChange: (hours: number, minutes: number) => void;
  label?: string;
  icon?: LucideIcon;
}) {
  const [open, setOpen] = useState(false);
  const { isDark } = useTheme();
  const iconColor = getColor("textSecondary", isDark);

  const timeString = `${date.getHours().toString().padStart(2, "0")}:${date
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;

  return (
    <View>
      <Pressable
        onPress={() => setOpen(true)}
        className="flex-row items-center justify-between active:opacity-60"
      >
        <View className="flex-row items-center gap-3">
          <Icon size={20} color={iconColor} />
          <Text className="text-text-primary text-body">{label}</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Text className="text-text-secondary text-caption">{timeString}</Text>
          <ChevronRight size={20} color={iconColor} />
        </View>
      </Pressable>

      {open && (
        <TimePickerPopup
          visible={open}
          hour={date.getHours()}
          minute={date.getMinutes()}
          onClose={() => setOpen(false)}
          onConfirm={(hours, minutes) => {
            onTimeChange(hours, minutes);
            setOpen(false);
          }}
        />
      )}
    </View>
  );
}
