import { View } from "react-native";

import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";
import { ACCENTS, getColor, withOpacity } from "@/data/colors";
import {
  CalendarItem,
  toCalendarDateKey,
} from "@/utils/calendar";

const START_HOUR = 7;
const END_HOUR = 22;
const CARD_HEIGHT = 348;
const PADDING_Y = 12;
const INNER_HEIGHT = CARD_HEIGHT - PADDING_Y * 2;
const HOUR_HEIGHT = INNER_HEIGHT / (END_HOUR - START_HOUR);
export const CALENDAR_TIME_COL_WIDTH = 30;
const HOUR_LINES = [7, 10, 13, 16, 19, 22];
const START_MINUTES = START_HOUR * 60;
const END_MINUTES = END_HOUR * 60;

function timeToY(minutes: number): number {
  return PADDING_Y + ((minutes - START_MINUTES) / 60) * HOUR_HEIGHT;
}

function eventIsPast(item: CalendarItem, date: Date): boolean {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  if (item.endMinutes !== null) {
    const end = new Date(year, month, day, 0, item.endMinutes);
    return end.getTime() < Date.now();
  }
  const endOfDay = new Date(year, month, day, 23, 59, 59);
  return endOfDay.getTime() < Date.now();
}

export default function CalendarWeekGrid({
  dates,
  selectedDate,
  itemsByDate,
}: {
  dates: Date[];
  selectedDate: Date;
  itemsByDate: Map<string, CalendarItem[]>;
}) {
  const { isDark, accent } = useTheme();
  const accentColor = ACCENTS[accent][isDark ? "dark" : "light"];
  const border = getColor("border", isDark);
  const secondary = getColor("textSecondary", isDark);
  const eventColor = getColor("event", isDark);
  const taskColor = getColor("task", isDark);
  const reminderColor = getColor("reminder", isDark);
  const selectedKey = toCalendarDateKey(selectedDate);

  return (
    <View
      className="bg-surface border border-border rounded-card overflow-hidden"
      style={{ height: CARD_HEIGHT }}
    >
      <View
        style={{
          position: "absolute",
          left: CALENDAR_TIME_COL_WIDTH,
          right: 0,
          top: 0,
          bottom: 0,
          flexDirection: "row",
        }}
      >
        {dates.map((date) => {
          const key = toCalendarDateKey(date);
          const isSelected = key === selectedKey;
          const items = itemsByDate.get(key) ?? [];
          const allDayEvents = items.filter(
            (item) => item.type === "event" && item.allDay,
          );
          const timedEvents = items.filter(
            (item) => item.type === "event" && !item.allDay,
          );
          const markers = items.filter(
            (item) =>
              (item.type === "task" && !item.allDay) ||
              item.type === "reminder",
          );

          return (
            <View key={key} style={{ flex: 1, position: "relative" }}>
              {isSelected ? (
                <View
                  style={{
                    position: "absolute",
                    top: 2,
                    bottom: 2,
                    left: 2,
                    right: 2,
                    borderRadius: 12,
                    backgroundColor: withOpacity(
                      accentColor,
                      isDark ? 0.14 : 0.09,
                    ),
                  }}
                />
              ) : null}

              {HOUR_LINES.map((hour) => (
                <View
                  key={hour}
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: timeToY(hour * 60),
                    height: 1,
                    backgroundColor: border,
                  }}
                />
              ))}

              {allDayEvents.map((item, index) => {
                const past = eventIsPast(item, date);
                return (
                  <View
                    key={item.key}
                    style={{
                      position: "absolute",
                      left: 4,
                      right: 4,
                      top: 2 + index * 6,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: past
                        ? withOpacity(eventColor, isDark ? 0.28 : 0.35)
                        : eventColor,
                    }}
                  />
                );
              })}

              {timedEvents.map((item) => {
                if (
                  item.startMinutes === null ||
                  item.endMinutes === null
                ) {
                  return null;
                }
                const start = Math.max(item.startMinutes, START_MINUTES);
                const end = Math.min(
                  Math.max(item.endMinutes, item.startMinutes + 1),
                  END_MINUTES,
                );
                if (end <= start) return null;

                const top = timeToY(start);
                const height = Math.max(7, timeToY(end) - top);
                const past = eventIsPast(item, date);

                return (
                  <View
                    key={item.key}
                    style={{
                      position: "absolute",
                      left: 4,
                      right: 4,
                      top,
                      height,
                      borderRadius: 6,
                      backgroundColor: past
                        ? withOpacity(eventColor, isDark ? 0.28 : 0.35)
                        : eventColor,
                    }}
                  />
                );
              })}

              {markers.map((item) => {
                if (
                  item.startMinutes === null ||
                  item.startMinutes < START_MINUTES ||
                  item.startMinutes > END_MINUTES
                ) {
                  return null;
                }
                const y = timeToY(item.startMinutes);
                if (item.type === "task") {
                  return (
                    <View
                      key={item.key}
                      style={{
                        position: "absolute",
                        left: "50%",
                        marginLeft: -6,
                        top: y - 6,
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        borderWidth: 3,
                        borderColor: taskColor,
                      }}
                    />
                  );
                }
                return (
                  <View
                    key={item.key}
                    style={{
                      position: "absolute",
                      left: "50%",
                      marginLeft: -5,
                      top: y - 5,
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      backgroundColor: reminderColor,
                      transform: [{ rotate: "45deg" }],
                    }}
                  />
                );
              })}
            </View>
          );
        })}
      </View>

      {HOUR_LINES.map((hour) => (
        <Text
          key={hour}
          className="text-caption text-text-secondary"
          style={{
            position: "absolute",
            left: 4,
            top: timeToY(hour * 60) - 9,
            color: secondary,
          }}
        >
          {String(hour).padStart(2, "0")}
        </Text>
      ))}
    </View>
  );
}
