import React from "react";
import { View, ScrollView, Pressable, PressableProps } from "react-native";
import { LucideIcon } from "lucide-react-native";
import Text from "@/components/ui/Text";
import { useColorScheme } from "nativewind";
import { getColor } from "@/data/colors";

export interface ChipData {
  id: string;
  label: string;
  icon?: LucideIcon;
  colorDot?: string;
}

interface ChipProps extends Omit<PressableProps, "onPress"> {
  label: string;
  selected?: boolean;
  icon?: LucideIcon;
  colorDot?: string;
  onPress?: () => void;
}

interface ChipsProps {
  data: ChipData[];
  selectedId: string;
  onSelect?: (id: string) => void;
  scrollable?: boolean;
}

export function Chip({
  label,
  selected = false,
  icon: Icon,
  colorDot,
  className,
  onPress,
  ...props
}: ChipProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const textColor = selected ? "text-on-accent" : "text-text-primary";
  const iconColor = selected ? "#FFFFFF" : getColor("textSecondary", isDark);

  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center justify-center h-8 px-3 rounded-chip border active:opacity-70 ${
        selected ? "bg-accent border-accent" : "bg-surface border-border"
      } ${className || ""}`}
      {...props}
    >
      {colorDot && (
        <View
          className="mr-1.5 w-2 h-2 rounded-pill"
          style={{ backgroundColor: colorDot }}
        />
      )}

      {Icon && <Icon size={14} color={iconColor} className="mr-1.5" />}

      <Text weight="semibold" className={`text-caption ${textColor}`}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function Chips({
  data,
  selectedId,
  onSelect,
  scrollable = true,
}: ChipsProps) {
  const items = data.map((item) => (
    <Chip
      key={item.id}
      label={item.label}
      icon={item.icon}
      colorDot={item.colorDot}
      selected={selectedId === item.id}
      onPress={() => onSelect?.(item.id)}
    />
  ));

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        style={{ flexGrow: 0 }}
        showsHorizontalScrollIndicator={false}
      >
        <View className="flex-row gap-2">{items}</View>
      </ScrollView>
    );
  }

  return <View className="flex-row flex-wrap gap-2">{items}</View>;
}
