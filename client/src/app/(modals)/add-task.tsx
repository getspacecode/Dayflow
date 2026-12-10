import { useTasks } from "@/api/task";
import ModalIndicator from "@/components/decoration/ModalIndicator";
import AreaPicker from "@/components/ui/AreaPicker";
import Chips from "@/components/ui/Chips";
import DateTimePicker from "@/components/ui/DateTimePicker";
import Group from "@/components/ui/Group";
import Input from "@/components/ui/Input";
import MultiSelect from "@/components/ui/MultiSelect";
import ProjectSelector from "@/components/ui/ProjectSelector";
import ReminderSelector from "@/components/ui/ReminderSelector";
import RepeatSelector from "@/components/ui/RepeatSelector";
import TagSelector from "@/components/ui/TagSelector";
import Text from "@/components/ui/Text";
import TimeSelector from "@/components/ui/TimeSelector";
import { router } from "expo-router";
import { Calendar } from "lucide-react-native";
import { useState } from "react";
import {
  Keyboard,
  Pressable,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const date = [
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "next-week", label: "Next Week" },
  { id: "pick-date", label: "Pick date", icon: Calendar },
];
const priorities = [
  { key: "P0", value: 0, color: "#ef4444" },
  { key: "P1", value: 1, color: "#F59E0B" },
  { key: "P2", value: 2, color: "#3B82F6" },
  { key: "P3", value: 3, color: "#9ca3af" },
];
type Form = {
  title: string;
  notes: string;
  date: Date;
  tags: string[];
  project: string | null;
  area: number | null;
  priority: number;
  reminder: number | null;
  repeat: string;
};
export default function AddTask() {
  const [selectedChip, setSelectedChip] = useState("today");
  const [data, setData] = useState<Form>({
    title: "",
    notes: "",
    date: new Date(),
    tags: [],
    project: null,
    area: null,
    priority: 0,
    reminder: null,
    repeat: "never",
  });

  const { mutate: createTask, isPending, error } = useTasks.useStore();

  const handleDateChip = (id: string) => {
    setSelectedChip(id);
    if (id === "today" || id === "tomorrow" || id === "next-week") {
      setData((prev) => {
        const next = new Date();
        next.setHours(prev.date.getHours(), prev.date.getMinutes(), 0, 0);
        if (id === "tomorrow") next.setDate(next.getDate() + 1);
        if (id === "next-week") next.setDate(next.getDate() + 7);
        return { ...prev, date: next };
      });
    }
  };

  const isTimeChip =
    selectedChip === "today" ||
    selectedChip === "tomorrow" ||
    selectedChip === "next-week";

  const handleSave = () => {
    createTask(
      {
        title: data.title.trim(),
        note: data.notes.trim() ? data.notes.trim() : null,
        dueAt: data.date.toISOString(),
        priority: data.priority,
        projectId: data.project,
        areaId: data.project ? null : data.area,
        reminder: data.reminder,
        repeat: data.repeat,
        tags: data.tags,
      },
      { onSuccess: () => router.back() },
    );
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="bg-bg flex-1">
        <ModalIndicator />
        <View className="p-4">
          <View className="flex flex-row justify-between items-center">
            <Pressable onPress={() => router.back()}>
              <Text weight="semibold" className="text-body text-accent">
                Cancel
              </Text>
            </Pressable>
            <Text weight="semibold" className="text-h1 text-center mr-2">
              New task
            </Text>
            <Pressable onPress={handleSave} disabled={isPending}>
              <Text
                weight="semibold"
                className={`text-body text-accent ${isPending ? "opacity-50" : ""}`}
              >
                {isPending ? "Saving..." : "Save"}
              </Text>
            </Pressable>
          </View>
          {error && (
            <Text className="text-danger text-caption mt-2">
              {error.message}
            </Text>
          )}
          <View className="mt-8 flex gap-3">
            <Input
              textClassName="text-h2"
              weight="semibold"
              placeholder="Title"
              value={data.title}
              onChangeText={(title) => setData((prev) => ({ ...prev, title }))}
            />
            <Input
              multiline
              textClassName="text-body"
              numberOfLines={4}
              textAlignVertical="top"
              placeholder="Add notes"
              value={data.notes}
              onChangeText={(notes) => setData((prev) => ({ ...prev, notes }))}
            />
          </View>
          <View className="mt-6 gap-1">
            <Text className="font-bold text-text-secondary text-lg">Date</Text>
            <Chips
              data={date}
              selectedId={selectedChip}
              onSelect={handleDateChip}
            />

            {selectedChip === "pick-date" && (
              <View className="mt-4 bg-surface border border-border p-2 rounded-md">
                <DateTimePicker
                  date={data.date}
                  onDateChange={(v) =>
                    setData((prev) => ({ ...prev, date: v }))
                  }
                />
              </View>
            )}
          </View>

          <View className="mt-6 gap-1">
            <Text className="font-bold text-lg text-text-secondary">
              Priority
            </Text>
            <MultiSelect
              onChange={(priority) =>
                setData((prev) => ({ ...prev, priority }))
              }
              items={priorities}
            />
          </View>
          <View className="mt-6">
            <Text
              weight="semibold"
              className="mb-2 text-text-secondary text-lg"
            >
              Tags
            </Text>
            <TagSelector
              onSelect={(tags) => setData((prev) => ({ ...prev, tags }))}
            />
          </View>
          <View className="mt-6">
            <Group>
              <ProjectSelector
                onSelect={(project) =>
                  setData((prev) => ({ ...prev, project }))
                }
              />
              {!data.project && (
                <AreaPicker
                  onSelect={(area) =>
                    setData((prev) => ({ ...prev, area }))
                  }
                />
              )}
              {isTimeChip && (
                <TimeSelector
                  date={data.date}
                  onTimeChange={(hours, minutes) =>
                    setData((prev) => {
                      const next = new Date(prev.date);
                      next.setHours(hours, minutes, 0, 0);
                      return { ...prev, date: next };
                    })
                  }
                />
              )}
              <ReminderSelector
                onSelect={(reminder) =>
                  setData((prev) => ({ ...prev, reminder }))
                }
              />
              <RepeatSelector
                onSelect={(repeat) => setData((prev) => ({ ...prev, repeat }))}
              />
            </Group>
          </View>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
