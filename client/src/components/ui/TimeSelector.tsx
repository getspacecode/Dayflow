import { useState } from "react";
import { Pressable, ScrollView, useColorScheme, View } from "react-native";
import { ChevronRight, Clock } from "lucide-react-native";
import Text from "./Text";
import Popup from "./Popup";

const hours = Array.from({ length: 24 }, (_, i) => i);
const minutes = Array.from({ length: 60 }, (_, i) => i);

export default function TimeSelector({
  date,
  onTimeChange,
}: {
  date: Date;
  onTimeChange: (hours: number, minutes: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [selectedHour, setSelectedHour] = useState(date.getHours());
  const [selectedMinute, setSelectedMinute] = useState(date.getMinutes());
  const theme = useColorScheme();
  const iconColor = theme === "dark" ? "#9ca3af" : "#6b7280";

  const handleOpen = () => {
    setSelectedHour(date.getHours());
    setSelectedMinute(date.getMinutes());
    setOpen(true);
  };

  const timeString = `${date.getHours().toString().padStart(2, "0")}:${date
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;

  return (
    <View>
      <Pressable
        onPress={handleOpen}
        className="flex-row items-center justify-between active:opacity-60"
      >
        <View className="flex-row items-center gap-3">
          <Clock size={20} color={iconColor} />
          <Text className="text-text-primary text-body">Time</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Text weight="semibold" className="text-text-secondary text-caption">
            {timeString}
          </Text>
          <ChevronRight size={20} color={iconColor} />
        </View>
      </Pressable>

      <Popup visible={open} onClose={() => setOpen(false)} title="Time" icon={Clock}>
        <View className="gap-4 pt-1">
          <View className="bg-surface rounded-xl border border-border p-3">
            <Text className="text-text-secondary text-micro font-bold mb-2 ml-1">
              HOUR
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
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

          <View className="bg-surface rounded-xl border border-border p-3">
            <Text className="text-text-secondary text-micro font-bold mb-2 ml-1">
              MINUTE
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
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

          <View className="flex-row gap-3">
            <Pressable
              onPress={() => setOpen(false)}
              className="flex-1 py-3 rounded-xl bg-surface border border-border items-center active:opacity-60"
            >
              <Text className="text-text-primary font-semibold">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onTimeChange(selectedHour, selectedMinute);
                setOpen(false);
              }}
              className="flex-1 py-3 rounded-xl bg-accent items-center active:opacity-80"
            >
              <Text className="text-white font-semibold">Confirm</Text>
            </Pressable>
          </View>
        </View>
      </Popup>
    </View>
  );
}
