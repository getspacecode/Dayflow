import BackButton from "@/components/core/BackButton";
import Text from "@/components/ui/Text";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Settings() {
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 bg-bg">
        <BackButton />
        <Text>Settings</Text>
      </View>
    </SafeAreaView>
  );
}
