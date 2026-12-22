import React, { useState } from "react";
import { View, Pressable, ScrollView } from "react-native";
import Text from "@/components/ui/Text";
import Popup from "@/components/ui/Popup";
import { projectIcons, IconData } from "@/data/icons";
import { useTheme } from "@/context/ThemeContext";
import { getColor, PROJECT_PALETTE } from "@/data/colors";

interface IconPickerProps {
  selectedIcon: IconData;
  onSelect: (icon: IconData) => void;
  color?: string;
  onColorSelect?: (hex: string) => void;
}

export default function IconPicker({
  selectedIcon,
  onSelect,
  color,
  onColorSelect,
}: IconPickerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [tempIcon, setTempIcon] = useState<IconData>(selectedIcon);
  const [tempColor, setTempColor] = useState(color || PROJECT_PALETTE[0]);
  const { isDark } = useTheme();
  const iconColor = getColor("textSecondary", isDark);
  const accent = getColor("accent", isDark);

  const openMore = () => {
    setTempIcon(selectedIcon);
    setTempColor(color || PROJECT_PALETTE[0]);
    setIsVisible(true);
  };

  return (
    <View>
      <Text weight="semibold" className="text-caption text-text-secondary mb-2">
        Icon
      </Text>
      <View className="flex-row justify-between">
        {projectIcons.slice(0, 6).map((item) => {
          const isSelected = selectedIcon.id === item.id;
          const Icon = item.icon;
          return (
            <Pressable
              key={item.id}
              onPress={() => onSelect(item)}
              className={`w-12 h-12 items-center justify-center rounded-card border ${
                isSelected
                  ? "bg-accent/10 border-accent"
                  : "bg-surface border-border active:bg-border/50"
              }`}
            >
              <Icon size={22} color={isSelected ? accent : iconColor} />
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={openMore} hitSlop={6} className="mt-3 self-start">
        <Text weight="semibold" className="text-body text-accent">
          More icons
        </Text>
      </Pressable>

      <Popup
        visible={isVisible}
        onClose={() => setIsVisible(false)}
        title="Icon and color"
        actionLabel="Done"
        onAction={() => setIsVisible(false)}
      >
        <ScrollView
          className="max-h-90"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 12 }}
        >
          <View className="flex-row flex-wrap gap-2">
            {projectIcons.map((item) => {
              const isSelected = tempIcon.id === item.id;
              const Icon = item.icon;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setTempIcon(item)}
                  className={`w-[15.5%] aspect-square items-center justify-center rounded-card border ${
                    isSelected
                      ? "bg-accent/10 border-accent"
                      : "bg-surface border-border active:bg-border/50"
                  }`}
                >
                  <Icon size={22} color={isSelected ? accent : iconColor} />
                </Pressable>
              );
            })}
          </View>

          {onColorSelect && (
            <View className="mt-6">
              <Text
                weight="semibold"
                className="text-caption text-text-secondary mb-2"
              >
                Color
              </Text>
              <View className="flex-row justify-between">
                {PROJECT_PALETTE.map((hex) => {
                  const active = tempColor.toUpperCase() === hex.toUpperCase();
                  return (
                    <Pressable
                      key={hex}
                      onPress={() => setTempColor(hex)}
                      className="w-9 h-9 items-center justify-center rounded-pill"
                      style={
                        active
                          ? { borderWidth: 2, borderColor: hex, padding: 3 }
                          : undefined
                      }
                    >
                      <View
                        className="w-6 h-6 rounded-pill"
                        style={{ backgroundColor: hex }}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </ScrollView>

        <Pressable
          onPress={() => {
            onSelect(tempIcon);
            if (onColorSelect) onColorSelect(tempColor);
            setIsVisible(false);
          }}
          className="mt-6 h-14 w-full rounded-card bg-accent items-center justify-center active:opacity-80"
        >
          <Text weight="semibold" className="text-on-accent text-body">
            Use this icon
          </Text>
        </Pressable>
      </Popup>
    </View>
  );
}
