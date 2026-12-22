import { Pressable, View } from "react-native";

import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  CalendarItem,
  formatCalendarItemDuration,
  formatCalendarItemTime,
} from "@/utils/calendar";

export default function CalendarItemRow({
  item,
  onPress,
  showDuration = false,
}: {
  item: CalendarItem;
  onPress?: () => void;
  showDuration?: boolean;
}) {
  const { isDark } = useTheme();
  const surface = getColor("surface", isDark);
  const eventColor = getColor("event", isDark);
  const taskColor = getColor("task", isDark);
  const reminderColor = getColor("reminder", isDark);
  const duration = showDuration ? formatCalendarItemDuration(item) : null;

  return (
    <Pressable onPress={onPress} className="flex-row active:opacity-70">
      <View style={{ width: 54 }}>
        <Text weight="semibold" className="text-body text-text-primary">
          {formatCalendarItemTime(item)}
        </Text>
        {duration ? (
          <Text className="text-caption text-text-secondary mt-0.5">
            {duration}
          </Text>
        ) : null}
      </View>

      <View style={{ width: 16, alignItems: "center" }}>
        <View
          style={{
            height: 20,
            width: 16,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {item.type === "event" ? (
            <View
              style={{
                width: 7,
                height: 18,
                borderRadius: 4,
                backgroundColor: eventColor,
              }}
            />
          ) : item.type === "task" ? (
            <View
              style={{
                width: 13,
                height: 13,
                borderRadius: 6.5,
                borderWidth: 3,
                borderColor: taskColor,
                backgroundColor: surface,
              }}
            />
          ) : (
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 2,
                backgroundColor: reminderColor,
                transform: [{ rotate: "45deg" }],
              }}
            />
          )}
        </View>
      </View>

      <View className="flex-1 pl-3 pb-4">
        <Text
          weight="medium"
          className="text-body text-text-primary"
          numberOfLines={2}
        >
          {item.title}
        </Text>
        {item.subtitle ? (
          <Text
            className="text-caption text-text-secondary mt-1"
            numberOfLines={1}
          >
            {item.subtitle}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
