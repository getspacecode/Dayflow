import { Pressable, View } from "react-native";

import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";
import { ACCENTS, getColor } from "@/data/colors";
import { CalendarItem, toCalendarDateKey } from "@/utils/calendar";

export default function CalendarWeekStrip({
  dates,
  selectedDate,
  itemsByDate,
  onSelect,
}: {
  dates: Date[];
  selectedDate: Date;
  itemsByDate: Map<string, CalendarItem[]>;
  onSelect: (date: Date) => void;
}) {
  const { isDark, accent } = useTheme();
  const accentColor = ACCENTS[accent][isDark ? "dark" : "light"];
  const primary = getColor("textPrimary", isDark);
  const eventColor = getColor("event", isDark);
  const taskColor = getColor("task", isDark);
  const reminderColor = getColor("reminder", isDark);
  const selectedKey = toCalendarDateKey(selectedDate);
  const todayKey = toCalendarDateKey(new Date());

  return (
    <View className="flex-row">
      {dates.map((date) => {
        const key = toCalendarDateKey(date);
        const isSelected = key === selectedKey;
        const isToday = key === todayKey;
        const items = itemsByDate.get(key) ?? [];
        const hasEvent = items.some((item) => item.type === "event");
        const hasTask = items.some((item) => item.type === "task");
        const hasReminder = items.some((item) => item.type === "reminder");

        return (
          <Pressable
            key={key}
            onPress={() => onSelect(date)}
            className="flex-1 items-center active:opacity-60"
            style={{ paddingBottom: 6 }}
          >
            <View
              className="items-center justify-center"
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: isToday ? accentColor : "transparent",
                borderWidth: isSelected && !isToday ? 2 : 0,
                borderColor: accentColor,
              }}
            >
              <Text
                weight="semibold"
                className="text-h2"
                style={{
                  color: isToday ? "#FFFFFF" : primary,
                }}
              >
                {date.getDate()}
              </Text>
            </View>

            <View
              className="flex-row items-center"
              style={{ height: 8, marginTop: 4, gap: 4 }}
            >
              {hasEvent ? (
                <View
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: eventColor,
                  }}
                />
              ) : null}
              {hasTask ? (
                <View
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: taskColor,
                  }}
                />
              ) : null}
              {hasReminder ? (
                <View
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: reminderColor,
                  }}
                />
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
