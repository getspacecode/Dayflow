import { Pressable } from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { router } from "expo-router";
import { useColorScheme } from "nativewind";

export default function BackButton() {
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? "#F9FAFB" : "#111827";

  return (
    <Pressable
      onPress={() => router.back()}
      className="absolute top-0 left-6 z-10 p-2 bg-surface rounded-full border border-border shadow-sm active:opacity-50"
    >
      <ArrowLeft size={24} color={iconColor} />
    </Pressable>
  );
}
