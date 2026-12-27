import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ChevronRight, type LucideIcon } from "lucide-react-native";
import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";

export function RelatedSection({
  title,
  count,
  delay = 0,
  children,
}: {
  title: string;
  count: number;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(400)}
      className="mt-8"
    >
      <View className="flex-row items-center justify-between mb-3">
        <Text weight="semibold" className="text-h2">
          {title}
        </Text>
        <Text weight="semibold" className="text-text-secondary text-caption">
          {count}
        </Text>
      </View>
      <View className="bg-surface border border-border rounded-card overflow-hidden">
        {children}
      </View>
    </Animated.View>
  );
}

export function RelatedRow({
  icon: Icon,
  color,
  title,
  subtitle,
  onPress,
  isLast,
}: {
  icon: LucideIcon;
  color: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  isLast?: boolean;
}) {
  const { isDark } = useTheme();
  const chevronColor = getColor("textSecondary", isDark);

  return (
    <>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        className="flex-row items-center gap-3 px-4 py-3.5 active:opacity-60"
      >
        <View
          className="w-9 h-9 rounded-card items-center justify-center"
          style={{ backgroundColor: withOpacity(color, 0.16) }}
        >
          <Icon size={18} color={color} />
        </View>
        <View className="flex-1">
          <Text
            weight="medium"
            className="text-body text-text-primary"
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              className="text-caption text-text-secondary mt-0.5"
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {onPress ? <ChevronRight size={18} color={chevronColor} /> : null}
      </Pressable>
      {!isLast && <View className="h-px bg-border ml-16" />}
    </>
  );
}
