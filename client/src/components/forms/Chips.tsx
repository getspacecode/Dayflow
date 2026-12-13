import React from "react";
import { View, ScrollView, Pressable, PressableProps } from "react-native";
import { LucideIcon } from "lucide-react-native";
import Text from "@/components/common/Text";
import { useColorScheme } from "nativewind";

// --- Types ---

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

// --- Single Chip Component ---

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

  const baseClasses =
    "flex-row items-center justify-center h-10 px-3 py-1.5 rounded-md border";
  const selectedClasses = selected
    ? "bg-accent border-accent"
    : "bg-surface border-border active:opacity-60";

  const textColor = selected ? "text-white" : "text-text-secondary";
  const iconColor = selected ? "#FFFFFF" : isDark ? "#9CA3AF" : "#6B7280";

  return (
    <Pressable
      onPress={onPress}
      className={`${baseClasses} ${selectedClasses} ${className || ""}`}
      {...props}
    >
      {colorDot && (
        <Text
          style={{ color: colorDot }}
          className="mr-1.5 text-[16px] leading-none"
        >
          ●
        </Text>
      )}

      {Icon && <Icon size={14} color={iconColor} className="mr-1.5" />}

      <Text
        className={`text-caption ${Icon && "ml-2"} font-medium ${textColor}`}
        style={{ lineHeight: 18 }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

// --- Chips Wrapper Component ---

export default function Chips({
  data,
  selectedId,
  onSelect,
  scrollable = true,
}: ChipsProps) {
  const renderChips = () => (
    <View className="flex-row border flex-wrap gap-2 py-2">
      {data.map((item) => (
        <Chip
          key={item.id}
          label={item.label}
          icon={item.icon}
          colorDot={item.colorDot}
          selected={selectedId === item.id}
          onPress={() => onSelect?.(item.id)}
        />
      ))}
    </View>
  );

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        style={{ flexGrow: 0 }}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16 }}
      >
        <View className="flex-row gap-2">
          {data.map((item) => (
            <Chip
              key={item.id}
              label={item.label}
              icon={item.icon}
              colorDot={item.colorDot}
              selected={selectedId === item.id}
              onPress={() => onSelect?.(item.id)}
            />
          ))}
        </View>
      </ScrollView>
    );
  }

  return renderChips();
}
