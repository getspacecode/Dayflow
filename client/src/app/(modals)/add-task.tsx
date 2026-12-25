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
import ErrorState from "@/components/ui/ErrorState";
import TimePicker from "@/components/selectors/TimePicker";
import { router, useLocalSearchParams } from "expo-router";
import { Calendar } from "lucide-react-native";
import { useState } from "react";
import { gql, useMutation, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ModalHeader, toast } from "@/components";
import {
  SetTaskNotificationDocument,
  SetTaskNotificationData,
  SetTaskNotificationVars,
  Task,
  TasksQuery,
  UpdateTaskDocument,
} from "@/api/task";
import {
  cancelTaskNotification,
  scheduleTaskNotification,
} from "@/data/tasksNotifications";

const CreateTaskDoc = gql`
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
type TaskMutationVars = {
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

function createDefaultForm(): Form {
  return {
    title: "",
    notes: "",
    date: new Date(),
    tags: [],
    project: null,
    area: null,
    priority: 0,
    reminder: null,
    repeat: "never",
  };
}

function formFromTask(task: Task): Form {
  return {
    title: task.title,
    notes: task.note ?? "",
    date: new Date(task.dueAt),
    tags: (task.tags ?? [])
      .map((tag) => tag.id)
      .filter((id): id is string => Boolean(id)),
    project: task.projectId ?? task.project?.id ?? null,
    area: task.areaId ?? task.area?.id ?? null,
    priority: task.priority ?? 0,
    reminder: task.reminder ?? null,
    repeat: task.repeat ?? "never",
  };
}

function TaskFormScreen({ task }: { task?: Task }) {
  const isEditing = Boolean(task?.id);
  const [selectedChip, setSelectedChip] = useState(
    isEditing ? "pick-date" : "today",
  );
  const [data, setData] = useState<Form>(() =>
    task ? formFromTask(task) : createDefaultForm(),
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const [{ fetching: creating, error: createError }, createTask] = useMutation<
    CreateTaskData,
    TaskMutationVars
  >(CreateTaskDoc);
  const [{ fetching: updating, error: updateError }, updateTask] = useMutation<
    { updateTask: Task },
    TaskMutationVars & { id: string }
  >(UpdateTaskDocument);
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
    if (creating || updating) return;
    if (!data.project && !data.area) {
      setLocalError("Choose an area for this task.");
      return;
    }

    const variables: TaskMutationVars = {
      title: data.title.trim(),
      note: data.notes.trim() ? data.notes.trim() : null,
      dueAt: data.date.toISOString(),
      priority: data.priority,
      projectId: data.project,
      areaId: data.project ? null : data.area,
      reminder: data.reminder,
      repeat: data.repeat,
      tags: data.tags,
    };

    let savedTask: { id?: string; completed?: boolean } | null = null;
    if (isEditing && task?.id) {
      const result = await updateTask({ ...variables, id: task.id });
      if (result.error || !result.data?.updateTask) {
        setLocalError(result.error?.message ?? "Could not update task.");
        return;
      }
      savedTask = result.data.updateTask;
      await cancelTaskNotification(task.notificationId);
    } else {
      const result = await createTask(variables);
      if (result.error || !result.data?.createTask) {
        setLocalError(result.error?.message ?? "Could not create task.");
        return;
      }
      savedTask = result.data.createTask;
    }

    if (savedTask?.id) {
      const notificationId = await scheduleTaskNotification({
        id: savedTask.id,
        title: data.title.trim(),
        dueAt: data.date,
        completed: savedTask.completed ?? false,
        notificationId: null,
      });
      if (isEditing) {
        await setTaskNotification({
          id: savedTask.id,
          notificationId: notificationId ?? null,
        });
      } else if (notificationId) {
        await setTaskNotification({ id: savedTask.id, notificationId });
      }
    }

    toast(isEditing ? "Task updated" : "Task created");
    router.back();
  };

  const error = localError ?? (createError ?? updateError)?.message;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="bg-bg flex-1">
        <ModalHeader
          title={isEditing ? "Edit task" : "New task"}
          onSave={handleSave}
          onCancel={() => router.back()}
          isSaving={creating || updating}
          disabled={!data.title.trim() || creating || updating}
        />
        <ScrollView
          className="p-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <Text className="text-danger text-caption mt-2 mb-1">{error}</Text>
          ) : null}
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
              defaultValue={data.priority}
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
              defaultSelected={data.tags}
              onSelect={(tags) => setData((prev) => ({ ...prev, tags }))}
            />
          </Animated.View>
          <Animated.View
            entering={FadeInDown.delay(350).duration(350)}
            className="mt-6"
          >
            <Group>
              <ProjectSelector
                defaultValue={data.project}
                autoSelectFirst={!isEditing}
                onSelect={(project) =>
                  setData((prev) => ({ ...prev, project }))
                }
              />
              {!data.project && (
                <AreaPicker
                  defaultValue={data.area}
                  autoSelectFirst={!isEditing}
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
                defaultValue={data.reminder}
                onSelect={(reminder) =>
                  setData((prev) => ({ ...prev, reminder }))
                }
              />
              <RepeatSelector
                defaultValue={data.repeat}
                onSelect={(repeat) => setData((prev) => ({ ...prev, repeat }))}
              />
            </Group>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

export default function AddTask() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [{ data, fetching, error }, reexecute] = useQuery<{ tasks: Task[] }>({
    query: TasksQuery,
    pause: !id,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  if (!id) {
    return <TaskFormScreen key="new" />;
  }

  if (fetching && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader title="Edit task" onCancel={() => router.back()} />
        <ErrorState
          message="We couldn't load this task."
          onRetry={() => reexecute({ requestPolicy: "network-only" })}
        />
      </SafeAreaView>
    );
  }

  const task = data?.tasks.find((item) => item.id === id);
  if (!task) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader title="Edit task" onCancel={() => router.back()} />
        <View className="flex-1 items-center justify-center px-4">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Task not found
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return <TaskFormScreen key={task.id} task={task} />;
}
