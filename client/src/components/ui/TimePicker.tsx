import React, { useRef, useState, useEffect } from "react";
import {
  View,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import Text from "@/components/ui/Text";

interface TimePickerProps {
  initialTime: Date;
  onTimeChange: (time: Date) => void;
}

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;

const hours = Array.from({ length: 24 }, (_, i) =>
  i.toString().padStart(2, "0"),
);
const minutes = Array.from({ length: 60 }, (_, i) =>
  i.toString().padStart(2, "0"),
);

export default function TimePicker({
  initialTime,
  onTimeChange,
}: TimePickerProps) {
  const [selectedHour, setSelectedHour] = useState(initialTime.getHours());
  const [selectedMinute, setSelectedMinute] = useState(
    initialTime.getMinutes(),
  );

  const hourRef = useRef<ScrollView>(null);
  const minuteRef = useRef<ScrollView>(null);

  // Scroll to initial position
  useEffect(() => {
    setTimeout(() => {
      hourRef.current?.scrollTo({
        y: selectedHour * ITEM_HEIGHT,
        animated: false,
      });
      minuteRef.current?.scrollTo({
        y: selectedMinute * ITEM_HEIGHT,
        animated: false,
      });
    }, 100);
  }, []);

  const handleScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
    type: "hour" | "minute",
  ) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const index = Math.round(offsetY / ITEM_HEIGHT);

    if (type === "hour") {
      setSelectedHour(index);
    } else {
      setSelectedMinute(index);
    }

    const newDate = new Date(initialTime);
    if (type === "hour") newDate.setHours(index);
    else newDate.setMinutes(index);
    onTimeChange(newDate);
  };

  const renderColumn = (
    data: string[],
    selectedValue: number,
    ref: React.RefObject<ScrollView | null>,
    type: "hour" | "minute",
  ) => (
    <View style={{ height: ITEM_HEIGHT * VISIBLE_ITEMS, flex: 1 }}>
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        onScroll={(e) => handleScroll(e, type)}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingVertical: ITEM_HEIGHT * 2, // Centers the items
        }}
      >
        {data.map((val, index) => {
          const isSelected = index === selectedValue;
          return (
            <View
              key={val}
              style={{ height: ITEM_HEIGHT }}
              className="items-center justify-center"
            >
              <Text
                className={`text-3xl font-bold ${
                  isSelected ? "text-text-primary" : "text-text-secondary/40"
                }`}
              >
                {val}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View className="bg-surface rounded-xl border border-border overflow-hidden mb-4">
      <View className="flex-row relative">
        {/* Highlight Bar in the middle */}
        <View
          className="absolute w-full bg-accent/10 border-y border-accent/20 z-0"
          style={{
            top: ITEM_HEIGHT * 2,
            height: ITEM_HEIGHT,
          }}
          pointerEvents="none"
        />

        {renderColumn(hours, selectedHour, hourRef, "hour")}
        <View className="items-center justify-center z-10 pb-2">
          <Text className="text-3xl font-bold text-text-primary">:</Text>
        </View>
        {renderColumn(minutes, selectedMinute, minuteRef, "minute")}
      </View>
    </View>
  );
}
