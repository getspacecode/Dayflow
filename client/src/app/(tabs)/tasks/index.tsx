import Input from "@/components/common/Input";
import Text from "@/components/common/Text";
import AddButton from "@/components/layout/AddButton";
import { Search } from "lucide-react-native";
import {
  Keyboard,
  ScrollView,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import Segments from "@/components/forms/Segments";
import Button from "@/components/common/Button";
import { toast } from "@/components/common/Toast";

export default function Tasks() {
  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <AddButton />
          <Animated.View entering={FadeInDown.duration(350)}>
            <Text weight="bold" className="text-display">
              Tasks
            </Text>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(80).duration(350)}>
            <Input placeholder="Search tasks" className="mt-4" icon={Search} />
          </Animated.View>
          <View className="mt-12" />
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
