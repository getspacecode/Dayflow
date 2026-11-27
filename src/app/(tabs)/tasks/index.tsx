import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import AddButton from "@/components/usefull/AddButton";
import { Search } from "lucide-react-native";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Tasks() {
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Text
          className="text-5xl tracking-widest"
          style={{ fontWeight: "800" }}
        >
          Tasks
        </Text>
        <Input placeholder="Search tasks" className="mt-4" icon={Search} />
        <AddButton />
      </View>
    </SafeAreaView>
  );
}
