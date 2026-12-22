import { Pressable, View } from "react-native";
import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";

const OPTIONS = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "System" },
] as const;

export default function ThemeSelector() {
  const { mode, setMode } = useTheme();

  return (
    <View className="flex-row bg-bg border border-border rounded-card p-1">
      {OPTIONS.map(({ id, label }) => {
        const active = mode === id;
        return (
          <Pressable
            key={id}
            onPress={() => setMode(id)}
            className={`flex-1 items-center justify-center py-2 rounded-chip ${
              active ? "bg-accent" : ""
            }`}
          >
            <Text
              weight={active ? "semibold" : "regular"}
              className={`text-caption ${
                active ? "text-on-accent" : "text-text-secondary"
              }`}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
