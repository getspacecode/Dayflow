import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import AddButton from "@/components/core/AddButton";
import { Search } from "lucide-react-native";
import {
  Keyboard,
  ScrollView,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Segments from "@/components/ui/Segments";
import Button from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";

export default function Tasks() {
  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <AddButton />
          <Text weight="bold" className="text-display">
            Tasks
          </Text>
          <Input placeholder="Search tasks" className="mt-4" icon={Search} />
          <View className="mt-12" />
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
