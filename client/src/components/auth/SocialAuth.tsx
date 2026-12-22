import { Pressable, View } from "react-native";
import Text from "@/components/ui/Text";

export default function SocialAuth() {
  return (
    <View className="mt-6">
      <View className="flex-row items-center gap-3">
        <View className="flex-1 h-px bg-border" />
        <Text className="text-text-secondary text-caption">or</Text>
        <View className="flex-1 h-px bg-border" />
      </View>

      <Pressable className="mt-4 w-full h-14 rounded-card bg-surface border border-border items-center justify-center active:opacity-60">
        <Text weight="semibold" className="text-body text-text-primary">
          Continue with Google
        </Text>
      </Pressable>

      <Pressable className="mt-3 w-full h-14 rounded-card bg-surface border border-border items-center justify-center active:opacity-60">
        <Text weight="semibold" className="text-body text-text-primary">
          Continue with Apple
        </Text>
      </Pressable>
    </View>
  );
}
