import { Pressable, View } from "react-native";
import Text from "@/components/ui/Text";

interface PrioritySelectorProps {
  selected: number;
  onChange: (value: number) => void;
}

const priorities = [
  { label: "P0", value: 0, color: "#ef4444" },
  { label: "P1", value: 1, color: "#F59E0B" },
  { label: "P2", value: 2, color: "#3b82f6" },
  { label: "P3", value: 3, color: "#9ca3af" },
];

export default function PrioritySelector({
  selected,
  onChange,
}: PrioritySelectorProps) {
  return (
    <View className="flex-row bg-surface border border-border rounded-xl p-1 mt-2">
      {priorities.map((p) => {
        const isSelected = selected === p.value;
        return (
          <Pressable
            key={p.value}
            onPress={() => onChange(p.value)}
            className="flex-1 py-2 items-center rounded-lg"
            style={{
              backgroundColor: isSelected ? p.color : "transparent",
            }}
          >
            <Text
              className={`text-base font-semibold ${
                isSelected ? "text-white" : "text-text-secondary"
              }`}
            >
              {p.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
