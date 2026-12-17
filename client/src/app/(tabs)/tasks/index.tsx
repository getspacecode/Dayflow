import Input from "@/components/common/Input";
import Text from "@/components/common/Text";
import AddButton from "@/components/layout/AddButton";
import {
  AlarmClock,
  Check,
  Flag,
  Search,
  TrashIcon,
} from "lucide-react-native";
import {
  Keyboard,
  Pressable,
  ScrollView,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { gql, useMutation, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { Task as TaskT } from "@/api/task";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { useState } from "react";
import { cancelTaskNotification } from "@/data/tasksNotifications";
import { toast } from "@/components";

function Task({
  task,
  reexecute,
  typeOfDateFormat = "DateTime",
}: {
  task: TaskT;
  reexecute: () => void;
  typeOfDateFormat: "Time" | "DateTime";
}) {
  const [swiping, setSwiping] = useState(false);
  const dueAt = () => {
    const date = new Date(task.dueAt);
    if (typeOfDateFormat === "Time") {
      return `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
    }
    return `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
  };
  const [{ fetching: deleting, error: deleteError }, deleteTask] = useMutation(
    gql`
      mutation DeleteTask($id: ID!) {
        deleteTask(id: $id)
      }
    `,
  );
  const flagColor =
    task?.priority === 0
      ? "#ef4444"
      : task?.priority === 1
        ? "#f59e0b"
        : task?.priority === 2
          ? "#3b82f6"
          : "#9ca3af";
  if (deleteError) console.error(deleteError);
  return (
    <Swipeable
      friction={2}
      leftThreshold={60}
      rightThreshold={60}
      overshootLeft={false}
      overshootRight={false}
      onSwipeableOpenStartDrag={() => setSwiping(true)}
      onSwipeableClose={() => setSwiping(false)}
      onSwipeableWillClose={() => setSwiping(false)}
      renderLeftActions={() => (
        <View
          style={{ opacity: deleting ? 0.5 : 1 }}
          aria-disabled={deleting}
          className="bg-success justify-center items-center px-8 py-4 mr-5"
        >
          <Check size={15} />
          <Text weight="bold" className="text-[#000] text-caption">
            Done
          </Text>
        </View>
      )}
      renderRightActions={() => (
        <View
          className="flex-row"
          aria-disabled={deleting}
          style={{ opacity: deleting ? 0.5 : 1 }}
        >
          <Pressable className="bg-warning justify-center items-center px-4 py-4">
            <AlarmClock size={20} />
            <Text className="text-[#000] text-caption">Snooze</Text>
          </Pressable>

          <Pressable
            onPress={async () => {
              const id = task.id ?? "";
              await deleteTask({ id });
              await cancelTaskNotification(id);

              toast("Deleted successfully");
              reexecute();
            }}
            className="bg-danger justify-center items-center px-4 py-2"
          >
            <TrashIcon size={20} />
            <Text className="text-[#000] text-caption">Delete</Text>
          </Pressable>
        </View>
      )}
    >
      <View className="bg-bg">
        <View className="bg-bg p-2">
          <View
            className={`gap-2 ${deleting && "opacity-50"}`}
            aria-disabled={deleting}
          >
            <View className="flex-row gap-3 items-center">
              <View className="border-2 rounded-full border-text-secondary w-6 h-6" />

              <View className="gap-2 flex-1">
                <Text className="text-lg">{task.title}</Text>

                <View className="flex-row gap-3 items-center">
                  <View
                    className="w-3 h-3 rounded-[2px]"
                    style={{
                      backgroundColor: task.project?.color ?? task.area?.color,
                    }}
                  />
                  <Text className="text-sm text-text-secondary">
                    {task.project?.title ?? task.area?.name}
                  </Text>
                  <Text className="text-text-secondary text-sm">{dueAt()}</Text>
                </View>
              </View>
              <View className="flex-row gap-1">
                <Flag size={20} color={flagColor} />
                <Text className="text-caption text-text-secondary">
                  P{task?.priority}
                </Text>
              </View>
            </View>
          </View>
        </View>
        {!swiping && <View className="h-0.5 w-11/12 bg-border self-end" />}
      </View>
    </Swipeable>
  );
}
export default function Tasks() {
  const [{ data, error, fetching }, reexecute] = useQuery<{ tasks: TaskT[] }>({
    query: gql`
      query Task {
        tasks {
          id
          title
          note
          priority
          dueAt
          project {
            title
            color
          }
          area {
            name
            color
          }
        }
      }
    `,
    requestPolicy: "network-only",
  });
  if (error) console.error(error);
  const isLoading = fetching && !data;
  useFocusRefresh(reexecute);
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
          {!isLoading && (
            <ScrollView>
              {data?.tasks.map((t) => (
                <Task
                  reexecute={reexecute}
                  typeOfDateFormat="DateTime"
                  task={t}
                  key={t.id}
                />
              ))}
            </ScrollView>
          )}
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
