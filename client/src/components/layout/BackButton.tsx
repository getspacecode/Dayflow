import { Pressable } from "react-native";
import { ChevronLeft } from "lucide-react-native";
import { router } from "expo-router";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";

export default function BackButton({
  floating = true,
  onPress,
}: {
  floating?: boolean;
  onPress?: () => void;
}) {
  const { isDark } = useTheme();
  const iconColor = getColor("textPrimary", isDark);

  return (
    <Pressable
      onPress={onPress ?? (() => router.back())}
      className={`${
        floating ? "absolute top-0 left-4 z-10" : ""
      } w-11 h-11 items-center justify-center bg-surface rounded-pill border border-border active:opacity-60`}
    >
      <ChevronLeft size={22} color={iconColor} />
    </Pressable>
  );
}
