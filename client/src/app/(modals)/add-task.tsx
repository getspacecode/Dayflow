import AreaPicker from "@/components/selectors/AreaPicker";
import Chips from "@/components/ui/Chips";
import DateTimePicker from "@/components/selectors/DateTimePicker";
import Group from "@/components/ui/Group";
import Input from "@/components/ui/Input";
import MultiSelect from "@/components/ui/MultiSelect";
import ProjectSelector from "@/components/selectors/ProjectSelector";
import ReminderSelector from "@/components/selectors/ReminderSelector";
import RepeatSelector from "@/components/selectors/RepeatSelector";
import TagSelector from "@/components/selectors/TagSelector";
import Text from "@/components/ui/Text";
import TimePicker from "@/components/selectors/TimePicker";
import { router } from "expo-router";
import { Calendar } from "lucide-react-native";
import { useState } from "react";
import { gql, useMutation } from "urql";
import {
  Keyboard,
  ScrollView,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ModalHeader } from "@/components";
import {
  SetTaskNotificationDocument,
  SetTaskNotificationData,
  SetTaskNotificationVars,
} from "@/api/task";
import { scheduleTaskNotification } from "@/data/tasksNotifications";

const CreateTaskDocument = gql`
  mutation CreateTask(
    $title: String!
    $note: String
    $dueAt: String!
    $priority: Int
    $projectId: ID
    $areaId: ID
    $reminder: Int
    $repeat: String
    $completed: Boolean
    $tags: [ID!]
  ) {
    createTask(
      title: $title
      note: $note
      dueAt: $dueAt
      priority: $priority
      projectId: $projectId
      areaId: $areaId
      reminder: $reminder
      repeat: $repeat
      completed: $completed
      tags: $tags
    ) {
      id
    }
  }
`;

type CreateTaskData = { createTask: { id: string } };
type CreateTaskVars = {
  title: string;
  note: string | null;
  dueAt: string;
  priority: number;
  projectId: string | null;
  areaId: string | null;
  reminder: number | null;
  repeat: string;
  tags: string[];
};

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
  area: string | null;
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

  const [{ error }, createTask] = useMutation<CreateTaskData, CreateTaskVars>(
    CreateTaskDocument,
  );
  const [, setTaskNotification] = useMutation<
    SetTaskNotificationData,
    SetTaskNotificationVars
  >(SetTaskNotificationDocument);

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

  const handleSave = async () => {
    const result = await createTask({
      title: data.title.trim(),
      note: data.notes.trim() ? data.notes.trim() : null,
      dueAt: data.date.toISOString(),
      priority: data.priority,
      projectId: data.project,
      areaId: data.project ? null : data.area,
      reminder: data.reminder,
      repeat: data.repeat,
      tags: data.tags,
    });
    const created = result.data?.createTask;
    if (result.error || !created) return;

    const notificationId = await scheduleTaskNotification({
      id: created.id,
      title: data.title.trim(),
      dueAt: data.date,
      completed: false,
      notificationId: null,
    });
    if (notificationId) {
      await setTaskNotification({ id: created.id, notificationId });
    }

    router.back();
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="bg-bg flex-1">
        <ModalHeader
          title="New task"
          onSave={handleSave}
          onCancel={() => router.back()}
        />
        <ScrollView className="p-4">
          {error && (
            <Text className="text-danger text-caption mt-2">
              {error.message}
            </Text>
          )}
          <Animated.View
            entering={FadeInDown.delay(70).duration(350)}
            className="mt-8 flex gap-3"
          >
            <Input
              textClassName="text-body"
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
          </Animated.View>
          <Animated.View
            entering={FadeInDown.delay(140).duration(350)}
            className="mt-6 gap-1"
          >
            <Text
              weight="semibold"
              className="text-text-secondary text-caption"
            >
              Date
            </Text>
            <Chips
              data={date}
              selectedId={selectedChip}
              onSelect={handleDateChip}
            />

            {selectedChip === "pick-date" && (
              <View className="mt-4 bg-surface border border-border p-2 rounded-card">
                <DateTimePicker
                  date={data.date}
                  onDateChange={(v) => {
                    if (v) setData((prev) => ({ ...prev, date: v }));
                  }}
                />
              </View>
            )}
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(210).duration(350)}
            className="mt-6 gap-1"
          >
            <Text
              weight="semibold"
              className="text-text-secondary text-caption"
            >
              Priority
            </Text>
            <MultiSelect
              onChange={(priority) =>
                setData((prev) => ({ ...prev, priority }))
              }
              items={priorities}
            />
          </Animated.View>
          <Animated.View
            entering={FadeInDown.delay(280).duration(350)}
            className="mt-6"
          >
            <Text
              weight="semibold"
              className="mb-2 text-text-secondary text-caption"
            >
              Tags
            </Text>
            <TagSelector
              onSelect={(tags) => setData((prev) => ({ ...prev, tags }))}
            />
          </Animated.View>
          <Animated.View
            entering={FadeInDown.delay(350).duration(350)}
            className="mt-6"
          >
            <Group>
              <ProjectSelector
                onSelect={(project) =>
                  setData((prev) => ({ ...prev, project }))
                }
              />
              {!data.project && (
                <AreaPicker
                  onSelect={(area) => setData((prev) => ({ ...prev, area }))}
                />
              )}
              {isTimeChip && (
                <TimePicker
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
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
