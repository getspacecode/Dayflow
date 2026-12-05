import BackButton from "@/components/core/BackButton";
import Text from "@/components/ui/Text";
import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import { Pressable, useColorScheme, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Projects() {
  const theme = useColorScheme();
  return (
    <SafeAreaView className="bg-bg flex-1">
      <View className="flex-1 p-2">
        <BackButton />
        <Pressable
          onPress={() => router.push("/(modals)/add-project")}
          className="absolute top-0 right-6 border p-2 border-border bg-surface rounded-full"
        >
          <Plus color={theme == "dark" ? "#fff" : "#000"} />
        </Pressable>
        <View className="mt-12">
          <Text weight="bold" className="text-5xl">
            Projects
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
