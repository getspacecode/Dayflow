import React from "react";
import { Pressable, View } from "react-native";
import Text from "@/components/ui/Text";
import { PROJECT_PALETTE } from "@/data/colors";

interface ColorPickerProps {
  color: string;
  onSelect: (hex: string) => void;
}

export default function ColorPicker({ color, onSelect }: ColorPickerProps) {
  const selected = (color || "").toUpperCase();
  return (
    <View>
      <Text weight="semibold" className="text-caption text-text-secondary mb-2">
        Color
      </Text>
      <View className="flex-row justify-between items-center">
        {PROJECT_PALETTE.map((hex) => {
          const active = selected === hex.toUpperCase();
          return (
            <Pressable
              key={hex}
              onPress={() => onSelect(hex)}
              className="w-9 h-9 items-center justify-center rounded-pill active:opacity-70"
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
  );
}
