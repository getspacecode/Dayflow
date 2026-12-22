import { View } from "react-native";

import CalendarItemRow from "@/components/calendar/CalendarItemRow";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import { CalendarItem } from "@/utils/calendar";

export default function CalendarItemList({
  items,
  showDuration = false,
  onPressItem,
}: {
  items: CalendarItem[];
  showDuration?: boolean;
  onPressItem: (item: CalendarItem) => void;
}) {
  const { isDark } = useTheme();
  const border = getColor("border", isDark);

  return (
    <View>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: 61.5,
          top: 18,
          bottom: 20,
          width: 1,
          backgroundColor: border,
        }}
      />
      {items.map((item) => (
        <CalendarItemRow
          key={item.key}
          item={item}
          showDuration={showDuration}
          onPress={() => onPressItem(item)}
        />
      ))}
    </View>
  );
}
