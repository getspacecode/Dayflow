import React, { useState } from "react";
import { View, Pressable, ScrollView, useColorScheme } from "react-native";
import { Calendar, ChevronRight, ChevronLeft } from "lucide-react-native";
import Text from "./Text";
import Popup from "./Popup";
import { getColor } from "@/data/colors";

interface DateTimePickerProps {
  date: Date;
  onDateChange: (date: Date) => void;
  label?: string;
}

const hours = Array.from({ length: 24 }, (_, i) => i);
const minutes = Array.from({ length: 60 }, (_, i) => i);

export default function DateTimePicker({
  date,
  onDateChange,
  label = "Date & Time",
}: DateTimePickerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const theme = useColorScheme();
  const isDark = theme === "dark";
  const chevronColor = getColor("textSecondary", isDark);
  const accent = getColor("accent", isDark);
  const textPrimary = getColor("textPrimary", isDark);
  // Store date, hour, and minute separately to prevent state fighting
  const [tempDate, setTempDate] = useState(date);
  const [selectedHour, setSelectedHour] = useState(date.getHours());
  const [selectedMinute, setSelectedMinute] = useState(date.getMinutes());

  // Sync state when opening
  const handleOpen = () => {
    setTempDate(date);
    setSelectedHour(date.getHours());
    setSelectedMinute(date.getMinutes());
    setIsVisible(true);
  };

  const handleConfirm = () => {
    const finalDate = new Date(tempDate);
    finalDate.setHours(selectedHour);
    finalDate.setMinutes(selectedMinute);
    onDateChange(finalDate);
    setIsVisible(false);
  };

  const formatDate = (d: Date) => {
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    const dateStr = isToday
      ? "Today"
      : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const timeStr = d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return `${dateStr}, ${timeStr}`;
  };

  // --- Calendar Logic ---
  const daysInMonth = new Date(
    tempDate.getFullYear(),
    tempDate.getMonth() + 1,
    0,
  ).getDate();
  const firstDayOfMonth = new Date(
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

  return (
    <>
      {/* Trigger Row */}
      <Pressable
        onPress={handleOpen}
        className="flex-row items-center justify-between active:opacity-60"
      >
        <View className="flex-row items-center gap-3">
          <Calendar size={20} color={chevronColor} />
          <Text className="text-text-primary text-body">{label}</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Text className="text-text-secondary text-body">
            {formatDate(date)}
          </Text>
          <ChevronRight size={20} color={chevronColor} />
        </View>
      </Pressable>

      {/* Popup */}
      <Popup
        visible={isVisible}
        onClose={() => setIsVisible(false)}
        title={label}
        icon={Calendar}
      >
        <View className="gap-5 pt-2">
          {/* Calendar Header */}
          <View className="flex-row justify-between items-center bg-surface p-2 rounded-xl border border-border">
            <Pressable
              onPress={handlePrevMonth}
              className="p-2 active:opacity-60"
            >
              <ChevronLeft size={20} color={chevronColor} />
            </Pressable>
            <Text weight="semibold" className="text-text-primary">
              {tempDate.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </Text>
            <Pressable
              onPress={handleNextMonth}
              className="p-2 active:opacity-60"
            >
              <ChevronRight size={20} color={chevronColor} />
            </Pressable>
          </View>

          {/* Calendar Grid */}
          <View className="flex-row flex-wrap">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
              <View
                key={`header-${i}`}
                className="w-[14.28%] items-center pb-2"
              >
                <Text className="text-text-secondary text-micro font-bold">
                  {d}
                </Text>
              </View>
            ))}
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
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
                  {/* Styled inline to guarantee border-radius works everywhere */}
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: isSelected ? accent : "transparent",
                      borderWidth: isToday && !isSelected ? 1 : 0,
                      borderColor: accent,
                    }}
                  >
                    <Text
                      className="text-caption"
                      weight={isSelected ? "bold" : "regular"}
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

          {/* Time Selection (Scrollable Grid instead of Wheels) */}
          <View className="bg-surface rounded-xl border border-border overflow-hidden p-3 gap-4">
            {/* Hours */}
            <View>
              <Text className="text-text-secondary text-micro font-bold mb-2 ml-1">
                HOUR
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="gap-2"
              >
                {hours.map((h) => {
                  const isActive = selectedHour === h;
                  return (
                    <Pressable
                      key={`h-${h}`}
                      onPress={() => setSelectedHour(h)}
                      className={`w-12 h-10 items-center justify-center rounded-lg border ${
                        isActive
                          ? "bg-accent border-accent"
                          : "bg-bg border-border active:bg-border"
                      }`}
                    >
                      <Text
                        className={
                          isActive
                            ? "text-white font-bold"
                            : "text-text-primary"
                        }
                      >
                        {h.toString().padStart(2, "0")}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Minutes */}
            <View>
              <Text className="text-text-secondary text-micro font-bold mb-2 ml-1">
                MINUTE
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="gap-2"
              >
                {minutes.map((m) => {
                  const isActive = selectedMinute === m;
                  return (
                    <Pressable
                      key={`m-${m}`}
                      onPress={() => setSelectedMinute(m)}
                      className={`w-12 h-10 items-center justify-center rounded-lg border ${
                        isActive
                          ? "bg-accent border-accent"
                          : "bg-bg border-border active:bg-border"
                      }`}
                    >
                      <Text
                        className={
                          isActive
                            ? "text-white font-bold"
                            : "text-text-primary"
                        }
                      >
                        {m.toString().padStart(2, "0")}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </View>

          {/* Action Buttons */}
          <View className="flex-row gap-3 mt-2">
            <Pressable
              onPress={() => setIsVisible(false)}
              className="flex-1 py-3 rounded-xl bg-surface border border-border items-center active:opacity-60"
            >
              <Text className="text-text-primary font-semibold">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirm}
              className="flex-1 py-3 rounded-xl bg-accent items-center active:opacity-80"
            >
              <Text className="text-white font-semibold">Confirm</Text>
            </Pressable>
          </View>
        </View>
      </Popup>
    </>
  );
}
