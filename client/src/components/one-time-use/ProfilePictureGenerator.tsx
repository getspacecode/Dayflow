import { View } from "react-native";
import Text from "../ui/Text";
import { ACCENTS } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";

export default function ProfilePictureGenerator({ name }: { name: string }) {
  const { accent, isDark } = useTheme();
  const initials = name.trim().slice(0, 2).toUpperCase() || "?";
  const color = ACCENTS[accent][isDark ? "dark" : "light"];

  return (
    <View
      className="w-16 h-16 rounded-full items-center justify-center"
      style={{ backgroundColor: `${color}2E` }}
    >
      <Text weight="bold" className="text-h1">
        {initials}
      </Text>
    </View>
  );
}
