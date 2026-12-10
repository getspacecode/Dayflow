import { MoonIcon, SmartphoneIcon, SunIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";
import Text from "@/components/ui/Text";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";

const OPTIONS = [
  { id: "light", label: "Light", Icon: SunIcon },
  { id: "dark", label: "Dark", Icon: MoonIcon },
  { id: "system", label: "System", Icon: SmartphoneIcon },
] as const;

export default function ThemeSelector() {
  const { mode, setMode, isDark } = useTheme();

  return (
    <View className="flex-row bg-bg border border-border rounded-md p-1 gap-1">
      {OPTIONS.map(({ id, label, Icon }) => {
        const active = mode === id;
        return (
          <Pressable
            key={id}
            onPress={() => setMode(id)}
            className={`flex-1 flex-row items-center justify-center gap-2 py-2 rounded-sm ${
              active ? "bg-accent" : ""
            }`}
          >
            <Icon
              size={16}
              color={active ? "#ffffff" : getColor("textSecondary", isDark)}
            />
            <Text className={active ? "text-white" : "text-text-secondary"}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
