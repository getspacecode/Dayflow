import { View } from "react-native";
import Text from "@/components/ui/Text";
import { ACCENTS, withOpacity } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";

export default function ProfilePictureGenerator({ name }: { name: string }) {
  const { accent, isDark } = useTheme();
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";
  const color = ACCENTS[accent][isDark ? "dark" : "light"];

  return (
    <View
      className="w-16 h-16 rounded-pill items-center justify-center"
      style={{ backgroundColor: withOpacity(color, 0.18) }}
    >
      <Text weight="semibold" className="text-h1 text-text-primary">
        {initials}
      </Text>
    </View>
  );
}
