import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  type LucideIcon,
} from "lucide-react-native";
import Text from "@/components/ui/Text";
import Popup from "@/components/ui/Popup";
import Group from "@/components/ui/Group";
import { Chip } from "@/components/ui/Chips";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import { TimePickerPopup } from "./TimePicker";

interface DateTimePickerProps {
  date: Date | null;
  onDateChange: (date: Date | null) => void;
  label?: string;
  noDateLabel?: string;
  icon?: LucideIcon;
  dateOnly?: boolean;
}

function formatTime(hour: number, minute: number) {
  return `${hour.toString().padStart(2, "0")}:${minute
    .toString()
    .padStart(2, "0")}`;
}

function formatDate(
  d: Date | null,
  noDateLabel: string,
  dateOnly = false,
) {
  if (!d) return noDateLabel;
  const today = new Date();
  const isToday = d.toDateString() === today.toDateString();
  const dateStr = isToday
    ? "Today"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return dateOnly
    ? dateStr
    : `${dateStr}, ${formatTime(d.getHours(), d.getMinutes())}`;
}

export default function DateTimePicker({
  date,
  onDateChange,
  label = "Date & Time",
  noDateLabel = "No date",
  icon: Icon = Calendar,
  dateOnly = false,
}: DateTimePickerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const accent = getColor("accent", isDark);
  const textPrimary = getColor("textPrimary", isDark);

  const initialDate = date ?? new Date();
  const [tempDate, setTempDate] = useState<Date>(initialDate);
  const [selectedHour, setSelectedHour] = useState(date ? date.getHours() : 9);
  const [selectedMinute, setSelectedMinute] = useState(
    date ? date.getMinutes() : 0,
  );

  const handleOpen = () => {
    const base = date ?? new Date();
    setTempDate(base);
    setSelectedHour(date ? base.getHours() : 9);
    setSelectedMinute(date ? base.getMinutes() : 0);
    setIsVisible(true);
  };

  const applyDate = () => {
    const finalDate = new Date(tempDate);
    finalDate.setHours(selectedHour, selectedMinute, 0, 0);
    onDateChange(finalDate);
  };

  const daysInMonth = new Date(
    tempDate.getFullYear(),
    tempDate.getMonth() + 1,
    0,
  ).getDate();
  const firstDay = new Date(
    tempDate.getFullYear(),
    tempDate.getMonth(),
    1,
  ).getDay();

  const handlePrevMonth = () => {
    const d = new Date(tempDate);
    d.setMonth(d.getMonth() - 1);
    setTempDate(d);
  };
  const handleNextMonth = () => {
    const d = new Date(tempDate);
    d.setMonth(d.getMonth() + 1);
    setTempDate(d);
  };
  const handleSelectDay = (day: number) => {
    const d = new Date(tempDate);
    d.setDate(day);
    setTempDate(d);
  };

  const quickDates = [
    { id: "today", label: "Today", get: () => new Date() },
    {
      id: "tomorrow",
      label: "Tomorrow",
      get: () => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        return d;
      },
    },
    {
      id: "next-week",
      label: "Next week",
      get: () => {
        const d = new Date();
        d.setDate(d.getDate() + 7);
        return d;
      },
    },
  ];
  const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

  const finalDate = new Date(tempDate);
  finalDate.setHours(selectedHour, selectedMinute, 0, 0);

  return (
    <>
      <Pressable
        onPress={handleOpen}
        className="flex-row items-center justify-between active:opacity-60"
      >
        <View className="flex-row items-center gap-3">
          <Icon size={20} color={secondary} />
          <Text className="text-text-primary text-body">{label}</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Text className="text-text-secondary text-caption">
            {formatDate(date, noDateLabel, dateOnly)}
          </Text>
          <ChevronRight size={20} color={secondary} />
        </View>
      </Pressable>

      <Popup
        visible={isVisible}
        onClose={() => setIsVisible(false)}
        title={dateOnly ? "Date" : "Date and time"}
        actionLabel="Done"
        onAction={() => {
          applyDate();
          setIsVisible(false);
        }}
      >
        <ScrollView showsVerticalScrollIndicator={false} className="max-h-140">
          <View className="flex-row justify-between items-center mb-3">
            <Text weight="semibold" className="text-h2">
              {tempDate.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </Text>
            <View className="flex-row items-center gap-3">
              <Pressable
                onPress={handlePrevMonth}
                hitSlop={8}
                className="active:opacity-60"
              >
                <ChevronLeft size={20} color={secondary} />
              </Pressable>
              <Pressable
                onPress={handleNextMonth}
                hitSlop={8}
                className="active:opacity-60"
              >
                <ChevronRight size={20} color={secondary} />
              </Pressable>
            </View>
          </View>

          <View className="flex-row flex-wrap">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <View
                key={`header-${i}`}
                className="w-[14.28%] items-center pb-2"
              >
                <Text
                  weight="semibold"
                  className="text-text-secondary text-micro"
                >
                  {d}
                </Text>
              </View>
            ))}
            {Array.from({ length: (firstDay + 6) % 7 }).map((_, i) => (
              <View key={`empty-${i}`} className="w-[14.28%] h-10" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isSelected = tempDate.getDate() === day;
              const isToday =
                new Date().getDate() === day &&
                new Date().getMonth() === tempDate.getMonth() &&
                new Date().getFullYear() === tempDate.getFullYear();

              return (
                <Pressable
                  key={`day-${day}`}
                  onPress={() => handleSelectDay(day)}
                  className="w-[14.28%] h-10 items-center justify-center"
                >
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: isSelected ? accent : "transparent",
                      borderWidth: isToday && !isSelected ? 1.5 : 0,
                      borderColor: accent,
                    }}
                  >
                    <Text
                      weight={isSelected ? "semibold" : "regular"}
                      className="text-caption"
                      style={{
                        color: isSelected
                          ? "#FFFFFF"
                          : isToday
                            ? accent
                            : textPrimary,
                      }}
                    >
                      {day}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View className="flex-row flex-wrap gap-2 mt-4">
            {quickDates.map((q) => {
              const d = q.get();
              return (
                <Chip
                  key={q.id}
                  label={q.label}
                  selected={isSameDay(tempDate, d)}
                  onPress={() => setTempDate(q.get())}
                />
              );
            })}
            <Chip
              label="No date"
              selected={!date}
              onPress={() => {
                onDateChange(null);
                setIsVisible(false);
              }}
            />
          </View>

          {!dateOnly ? (
            <View className="mt-4">
              <Group>
                <Pressable
                  onPress={() => setTimeOpen(true)}
                  className="flex-row items-center justify-between active:opacity-60"
                >
                  <View className="flex-row items-center gap-3">
                    <Clock size={20} color={secondary} />
                    <Text className="text-text-primary text-body">Time</Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <Text className="text-text-secondary text-caption">
                      {formatTime(selectedHour, selectedMinute)}
                    </Text>
                    <ChevronRight size={20} color={secondary} />
                  </View>
                </Pressable>
              </Group>
            </View>
          ) : null}

          <Pressable
            onPress={() => {
              applyDate();
              setIsVisible(false);
            }}
            className="mt-5 h-14 rounded-card bg-accent items-center justify-center active:opacity-80"
          >
            <Text weight="semibold" className="text-on-accent text-body">
              Set {formatDate(finalDate, noDateLabel, dateOnly)}
            </Text>
          </Pressable>
        </ScrollView>
      </Popup>

      {timeOpen && (
        <TimePickerPopup
          visible={timeOpen}
          hour={selectedHour}
          minute={selectedMinute}
          onClose={() => setTimeOpen(false)}
          onConfirm={(hour, minute) => {
            setSelectedHour(hour);
            setSelectedMinute(minute);
            setTimeOpen(false);
          }}
        />
      )}
    </>
  );
}
