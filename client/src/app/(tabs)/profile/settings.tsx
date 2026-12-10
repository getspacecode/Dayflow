import BackButton from "@/components/core/BackButton";
import AccentColorSelector from "@/components/ui/AccentColorSelector";
import Group from "@/components/ui/Group";
import Text from "@/components/ui/Text";
import ThemeSelector from "@/components/ui/ThemeSelector";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Settings() {
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 bg-bg">
        <BackButton />
        <View className="mt-1 ml-21">
          <Text weight="bold" className="text-2xl">
            Settings
          </Text>
        </View>
        <View className="p-2 mt-6">
          <Text weight="bold" className="text-xl">
            Appearance
          </Text>
          <Group>
            <View className="gap-3">
              <Text weight="semibold">Theme</Text>
              <ThemeSelector />
            </View>
            <View className="gap-3">
              <Text weight="semibold">Accent</Text>
              <AccentColorSelector />
            </View>
          </Group>
        </View>
      </View>
    </SafeAreaView>
  );
}
