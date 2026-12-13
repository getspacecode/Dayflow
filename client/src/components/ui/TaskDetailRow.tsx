import { Pressable, View } from "react-native";
import Text from "@/components/common/Text";
import { LucideIcon, ChevronRight } from "lucide-react-native";

interface TaskDetailRowProps {
  icon: LucideIcon;
  label: string;
  value?: string;
  valueColor?: string; // Optional color for the value (e.g., project color dot)
  showColorDot?: boolean;
  isLast?: boolean;
  onPress?: () => void;
}

export default function TaskDetailRow({
  icon: Icon,
  label,
  value,
  valueColor,
  showColorDot,
  isLast,
  onPress,
}: TaskDetailRowProps) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center justify-between py-4 px-4 active:opacity-60 ${
        !isLast ? "border-b border-border" : ""
      }`}
    >
      <View className="flex-row items-center gap-3">
        <Icon size={20} color="#9CA3AF" />
        <Text className="text-body text-text-primary font-medium">{label}</Text>
      </View>
      <View className="flex-row items-center gap-2">
        {showColorDot && (
          <View
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: valueColor || "#6366F1" }}
          />
        )}
        {value && (
          <Text className="text-text-secondary text-body">{value}</Text>
        )}
        <ChevronRight size={20} color="#6B7280" />
      </View>
    </Pressable>
  );
}
