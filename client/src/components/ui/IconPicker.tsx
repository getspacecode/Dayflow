import React, { useState } from "react";
import { View, Pressable, ScrollView, useColorScheme } from "react-native";
import { ChevronRight, LayoutGrid } from "lucide-react-native";
import Text from "./Text";
import Popup from "./Popup";
import { projectIcons, IconData } from "@/data/icons";
import { getColor } from "@/data/colors";

interface IconPickerProps {
  selectedIcon: IconData;
  onSelect: (icon: IconData) => void;
}

export default function IconPicker({
  selectedIcon,
  onSelect,
}: IconPickerProps) {
  const [isVisible, setIsVisible] = useState(false);

  const handleSelect = (icon: IconData) => {
    onSelect(icon);
    setIsVisible(false);
  };
  const theme = useColorScheme();
  const isDark = theme === "dark";
  const chevronColor = getColor("textSecondary", isDark);
  const accent = getColor("accent", isDark);
  return (
    <>
      {/* Trigger Row */}
      <Pressable
        onPress={() => setIsVisible(true)}
        className="flex-row items-center justify-between active:opacity-60"
      >
        <View className="flex-row items-center gap-3">
          <selectedIcon.icon size={20} color={chevronColor} />
          <Text className="text-text-primary text-base">Icon</Text>
        </View>
        <ChevronRight size={20} color={chevronColor} />
      </Pressable>

      {/* Popup */}
      <Popup
        visible={isVisible}
        onClose={() => setIsVisible(false)}
        title="Select Icon"
        icon={LayoutGrid}
      >
        <ScrollView
          className="max-h-[300px]"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          <View className="flex-row flex-wrap justify-between gap-y-4 pt-2">
            {projectIcons.map((item) => {
              const isSelected = selectedIcon.id === item.id;
              const Icon = item.icon;

              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleSelect(item)}
                  className={`w-[22%] aspect-square items-center justify-center rounded-xl border ${
                    isSelected
                      ? "bg-accent/10 border-accent"
                      : "bg-surface border-border active:bg-border/50"
                  }`}
                >
                  <Icon
                    size={24}
                    color={isSelected ? accent : chevronColor}
                  />
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </Popup>
    </>
  );
}
