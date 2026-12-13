import Text from "@/components/common/Text";
import AddButton from "@/components/layout/AddButton";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Events() {
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Text>Events</Text>
        <AddButton />
      </View>
    </SafeAreaView>
  );
}
