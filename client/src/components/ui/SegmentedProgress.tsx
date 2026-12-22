import { withOpacity } from "@/data/colors";
import { View } from "react-native";

export default function SegmentedProgress({
  value,
  total,
  color,
  segments = 12,
}: {
  value: number;
  total: number;
  color: string;
  segments?: number;
}) {
  const count = Math.max(1, segments);
  const filled =
    total > 0
      ? Math.max(0, Math.min(count, Math.round((value / total) * count)))
      : 0;

  return (
    <View className="flex-row gap-1">
      {Array.from({ length: count }).map((_, i) => (
        <View
          key={i}
          className="flex-1 h-1.5 rounded-2xs"
          style={{
            backgroundColor: i < filled ? color : withOpacity(color, 0.2),
          }}
        />
      ))}
    </View>
  );
}
