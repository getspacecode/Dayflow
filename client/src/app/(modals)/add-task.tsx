import Chips from "@/components/ui/Chips";
import Input from "@/components/ui/Input";
import MultiSelect from "@/components/ui/MultiSelect";
import Text from "@/components/ui/Text";
import { Calendar, Notebook, Pen } from "lucide-react-native";
import { useState } from "react";
import {
  Keyboard,
  Pressable,
  TouchableWithoutFeedback,
  View,
} from "react-native";
const date = [
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "next-week", label: "Next Week" },
  { id: "pick-date", label: "Pick date", icon: Calendar },
];
const priorities = [
  { key: "P0", value: 0, color: "#ef4444" },
  { key: "P1", value: 1, color: "#F59E0B" },
  { key: "P2", value: 2, color: "#3bb2f6" },
  { key: "P3", value: 3, color: "#9ca3af" },
];
import { SafeAreaView } from "react-native-safe-area-context";

export default function AddTask() {
  const [selectedChip, setSelectedChip] = useState("today");
  const [data, setData] = useState({
    title: "",
    notes: "",
    date: "",
    priority: 0,
  });

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="bg-bg flex-1">
        <View className="absolute left-1/2 -translate-x-1/2 top-3 items-center">
          <View className="h-1 w-24 bg-border rounded-full" />
        </View>
        <View className="p-4">
          <View className="flex flex-row justify-between items-center">
            <Pressable>
              <Text className="font-extrabold text-lg text-accent">Cancel</Text>
            </Pressable>
            <Text className="text-2xl text-center mr-2 tracking-wider justify-self-center font-extrabold">
              New task
            </Text>
            <Pressable>
              <Text className="text-lg font-extrabold text-accent">Save</Text>
            </Pressable>
          </View>
          <View className="mt-8 flex gap-3">
            <Input textClassName="text-xl font-semibold" placeholder="Title" />
            <Input
              multiline
              textClassName="text-lg font-semibold"
              numberOfLines={4}
              textAlignVertical="top"
              placeholder="Add notes"
            />
          </View>
          <View className="mt-6 gap-1 items-start">
            <Text className="font-bold text-text-secondary text-lg">Date</Text>
            <Chips
              data={date}
              selectedId={selectedChip}
              onSelect={(id) => setSelectedChip(id)}
            />
          </View>
          <View className="mt-6 gap-1">
            <Text className="font-bold text-lg text-text-secondary">
              Priority
            </Text>
            <MultiSelect
              onChange={(v) => setData({ ...data, priority: v })}
              items={priorities}
            />
          </View>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
