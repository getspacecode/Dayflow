import { Pressable, View } from "react-native";

import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";
import { ACCENTS, getColor } from "@/data/colors";
import { CalendarItem, toCalendarDateKey } from "@/utils/calendar";

const CELL_HEIGHT = 60;

export default function CalendarMonthGrid({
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
  const secondary = getColor("textSecondary", isDark);
  const eventColor = getColor("event", isDark);
  const taskColor = getColor("task", isDark);
  const reminderColor = getColor("reminder", isDark);
  const selectedKey = toCalendarDateKey(selectedDate);
  const todayKey = toCalendarDateKey(new Date());

  return (
    <View className="bg-surface border border-border rounded-card py-1.5">
      {Array.from({ length: 6 }).map((_, row) => (
        <View key={row} className="flex-row">
          {dates.slice(row * 7, row * 7 + 7).map((date) => {
            const key = toCalendarDateKey(date);
            const isSelected = key === selectedKey;
            const isToday = key === todayKey;
            const inMonth =
              date.getMonth() === selectedDate.getMonth() &&
              date.getFullYear() === selectedDate.getFullYear();
            const items = itemsByDate.get(key) ?? [];
            const hasEvent = items.some((item) => item.type === "event");
            const hasTask = items.some((item) => item.type === "task");
            const hasReminder = items.some(
              (item) => item.type === "reminder",
            );

            const textColor = isToday
              ? "#FFFFFF"
              : inMonth
                ? primary
                : secondary;

            return (
              <Pressable
                key={key}
                onPress={() => onSelect(date)}
                className="flex-1 items-center active:opacity-60"
                style={{ height: CELL_HEIGHT, paddingTop: 6 }}
              >
                <View
                  className="items-center justify-center"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: isToday ? accentColor : "transparent",
                    borderWidth: isSelected && !isToday ? 2 : 0,
                    borderColor: accentColor,
                  }}
                >
                  <Text
                    weight={isSelected || isToday ? "semibold" : "medium"}
                    className="text-body"
                    style={{ color: textColor }}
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
      ))}
    </View>
  );
}
