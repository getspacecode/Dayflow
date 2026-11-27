import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import { Notebook, Pen } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AddTask() {
  return (
    <SafeAreaView className="bg-bg flex-1">
      <View className="p-4">
        <View className="flex flex-row justify-between items-center">
          <Pressable>
            <Text className="font-extrabold text-xl text-accent">Cancel</Text>
          </Pressable>
          <Text className="text-2xl justify-self-center font-extrabold">
            New task
          </Text>
          <Pressable>
            <Text className="text-xl font-extrabold text-accent">Save</Text>
          </Pressable>
        </View>
        <View className="mt-8 flex gap-3">
          <Input icon={Pen} placeholder="Title" />
          <Input
            multiline
            numberOfLines={4}
            icon={Notebook}
            textAlignVertical="top"
            placeholder="Add notes"
          />
        </View>
        <View>
          <Text>Date</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
