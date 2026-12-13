import React from "react";
import { Pressable, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import Text from "./Text";

interface ListItemProps {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  rightElement?: React.ReactNode;
  showChevron?: boolean;
  isLast?: boolean;
  onPress?: () => void;
}

export default function ListItem({
  icon,
  title,
  subtitle,
  rightElement,
  showChevron,
  isLast,
  onPress,
}: ListItemProps) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center justify-between py-4 px-4 active:opacity-60 ${
        !isLast ? "border-b border-border" : ""
      }`}
    >
      {/* Left: icon + text */}
      <View className="flex-row items-center gap-3 flex-1 pr-3">
        {icon}
        <View className="flex-1">
          <Text weight="medium" className="text-body text-text-primary">
            {title}
          </Text>
          {subtitle && (
            <Text className="text-text-secondary text-caption mt-0.5">
              {subtitle}
            </Text>
          )}
        </View>
      </View>

      {/* Right: optional content + chevron */}
      <View className="flex-row items-center gap-2">
        {rightElement}
        {showChevron && <ChevronRight size={20} color="#6B7280" />}
      </View>
    </Pressable>
  );
}
