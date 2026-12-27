import { Area as AreaInfo, AreaTask } from "@/api/area";
import { EventsQuery, type Event } from "@/api/event";
import { GoalsQuery, type Goal } from "@/api/goal";
import { HabitsQuery, type Habit } from "@/api/habit";
import { RemindersQuery, type Reminder } from "@/api/reminder";
import { TasksQuery, type Task } from "@/api/task";
import {
  RelatedRow,
  RelatedSection,
} from "@/components/profile/RelatedSection";
import ColorPicker from "@/components/selectors/ColorPicker";
import Group from "@/components/ui/Group";
import Header from "@/components/ui/Header";
import IconPicker from "@/components/selectors/IconPicker";
import Input from "@/components/ui/Input";
import { closePopups } from "@/components/ui/PopupButton";
import SegmentedProgress from "@/components/ui/SegmentedProgress";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { toast } from "@/components/ui/Toast";
import { getColor, withOpacity } from "@/data/colors";
import { projectIcons } from "@/data/icons";
import { router, useLocalSearchParams } from "expo-router";
import {
  Bell,
  CalendarClock,
  Check,
  FileText,
  Folder,
  Repeat,
  Target,
  Trash2,
} from "lucide-react-native";
import { useCallback, useState } from "react";
import { gql, useMutation, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { isLocalMode } from "@/local/mode";
import { formatEventDayLabel, formatEventTime } from "@/utils/events";
import {
  formatGoalListDeadline,
  goalProgressLabel,
} from "@/utils/goals";
import { frequencyLabel } from "@/utils/habits";
import { formatEditedLabel, notePreview } from "@/utils/markdown";
import { reminderSubtitle } from "@/utils/reminders";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";

const AreaQuery = gql`
  query Area($id: ID!) {
    area(id: $id) {
      id
      name
      color
      icon
      projectsCount
      openItemsCount
      projects {
        id
        title
        color
        areaName
        done
        total
      }
      unprojectedTasks {
        id
        title
        dueAt
        completed
      }
      notes {
        id
        title
        content
        updatedAt
      }
    }
  }
`;

const UpdateAreaDocument = gql`
  mutation UpdateArea($id: ID!, $name: String, $color: String, $icon: String) {
    updateArea(id: $id, name: $name, color: $color, icon: $icon) {
      id
    }
  }
`;

const DeleteAreaDocument = gql`
  mutation DeleteArea($id: ID!) {
    deleteArea(id: $id)
  }
`;

type AreaNote = {
  id: string;
  title: string;
  content: string;
  updatedAt?: string | null;
};

type AreaData = { area: (AreaInfo & { notes?: AreaNote[] }) | null };
type AreaVars = { id: string };
type UpdateAreaData = { updateArea: { id: string } };
type UpdateAreaVars = { id: string; name: string; color: string; icon: string };
type DeleteAreaData = { deleteArea: boolean };
type DeleteAreaVars = { id: string };

function formatDue(dueAt: string | null) {
  if (!dueAt) return "No date";
  return new Date(dueAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function AreaTaskRow({ task, color }: { task: AreaTask; color: string }) {
  return (
    <View className="p-4 rounded-card border border-border bg-surface flex-row items-center gap-3">
      <View
        style={
          task.completed
            ? { backgroundColor: color, borderColor: color }
            : { borderColor: "#9CA3AF" }
        }
        className="w-6 h-6 rounded-pill border-2 items-center justify-center"
      >
        {task.completed && <Check size={14} color="#fff" />}
      </View>
      <View className="flex-1">
        <Text className="text-body">{task.title}</Text>
        <Text className="text-text-secondary text-caption mt-1">
          {formatDue(task.dueAt)}
        </Text>
      </View>
    </View>
  );
}

export default function Area() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useColorScheme();
  const isDark = theme === "dark";
  const offline = isLocalMode();
  const [{ data, error, fetching }, reexecute] = useQuery<
    AreaData,
    AreaVars
  >({
    query: AreaQuery,
    variables: { id },
    requestPolicy: "network-only",
  });
  const [{ data: tasksData }, reexecuteTasks] = useQuery<{ tasks: Task[] }>({
    query: TasksQuery,
    pause: !offline,
    requestPolicy: "network-only",
  });
  const [{ data: eventsData }, reexecuteEvents] = useQuery<{ events: Event[] }>({
    query: EventsQuery,
    pause: !offline,
    requestPolicy: "network-only",
  });
  const [{ data: remindersData }, reexecuteReminders] = useQuery<{
    reminders: Reminder[];
  }>({
    query: RemindersQuery,
    pause: !offline,
    requestPolicy: "network-only",
  });
  const [{ data: habitsData }, reexecuteHabits] = useQuery<{ habits: Habit[] }>({
    query: HabitsQuery,
    pause: !offline,
    requestPolicy: "network-only",
  });
  const [{ data: goalsData }, reexecuteGoals] = useQuery<{ goals: Goal[] }>({
    query: GoalsQuery,
    pause: !offline,
    requestPolicy: "network-only",
  });
  const refresh = useCallback(() => {
    reexecute({ requestPolicy: "network-only" });
    if (!offline) return;
    reexecuteTasks({ requestPolicy: "network-only" });
    reexecuteEvents({ requestPolicy: "network-only" });
    reexecuteReminders({ requestPolicy: "network-only" });
    reexecuteHabits({ requestPolicy: "network-only" });
    reexecuteGoals({ requestPolicy: "network-only" });
  }, [
    offline,
    reexecute,
    reexecuteEvents,
    reexecuteGoals,
    reexecuteHabits,
    reexecuteReminders,
    reexecuteTasks,
  ]);
  useFocusRefresh(refresh);
  const [{ fetching: updating }, updateArea] = useMutation<
    UpdateAreaData,
    UpdateAreaVars
  >(UpdateAreaDocument);
  const [{ fetching: deleting }, deleteArea] = useMutation<
    DeleteAreaData,
    DeleteAreaVars
  >(DeleteAreaDocument);
  const [draft, setDraft] = useState<{
    name?: string;
    color?: string;
    icon?: string;
  }>({});
  const updateData = {
    name: draft.name ?? data?.area?.name,
    color: draft.color ?? data?.area?.color,
    icon: draft.icon ?? data?.area?.icon,
  };

  const area = data?.area;
  const Icon = projectIcons.find((i) => i.id === area?.icon)?.icon ?? Folder;
  const projects = area?.projects ?? [];
  const projectIds = new Set(projects.map((project) => project.id));
  const belongsToArea = (item: {
    areaId?: string | null;
    projectId?: string | null;
  }) =>
    item.areaId === id ||
    Boolean(item.projectId && projectIds.has(item.projectId));
  const tasks: AreaTask[] = offline
    ? (tasksData?.tasks ?? [])
        .filter(belongsToArea)
        .map((task) => ({
          id: task.id ?? "",
          title: task.title,
          dueAt: task.dueAt ? String(task.dueAt) : null,
          completed: Boolean(task.completed),
        }))
    : (area?.unprojectedTasks ?? []);
  const areaEvents = offline
    ? (eventsData?.events ?? [])
        .filter(belongsToArea)
        .sort((a, b) =>
          `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`),
        )
    : [];
  const areaReminders = offline
    ? (remindersData?.reminders ?? [])
        .filter(
          (reminder) =>
            reminder.projectId != null && projectIds.has(reminder.projectId),
        )
        .sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return a.remindAt.localeCompare(b.remindAt);
        })
    : [];
  const areaHabits = offline
    ? (habitsData?.habits ?? []).filter((habit) => habit.areaId === id)
    : [];
  const areaGoals = offline
    ? (goalsData?.goals ?? []).filter(belongsToArea)
    : [];
  const areaNotes = area?.notes ?? [];
  const openItems = area?.openItemsCount ?? 0;
  const projectsCount = area?.projectsCount ?? projects.length;
  const subtitle = `${projectsCount} ${projectsCount === 1 ? "project" : "projects"}, ${openItems} open ${openItems === 1 ? "item" : "items"}`;
  const isLoading = fetching && !area;


  const handleUpdate = async () => {
    if (!updateData.name || !updateData.color || !updateData.icon) return;
    const result = await updateArea({
      id,
      name: updateData.name,
      color: updateData.color,
      icon: updateData.icon,
    });
    if (result.error || !result.data?.updateArea) {
      toast(result.error?.message ?? "Could not update area.");
      return;
    }
    closePopups();
    toast("Area updated");
    reexecute({ requestPolicy: "network-only" });
  };

  const handleDelete = async () => {
    const result = await deleteArea({ id });
    if (result.error || !result.data?.deleteArea) {
      toast(result.error?.message ?? "Could not delete area.");
      return;
    }
    closePopups();
    toast("Area deleted");
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          edit={{
            enabled: true,
            children: (
              <Group>
              <Input
                value={updateData?.name}
                onChangeText={(e) => setDraft({ ...draft, name: e })}
              />
              <ColorPicker
                color={updateData.color ?? "#ffffff"}
                onSelect={(v) => setDraft({ ...draft, color: v })}
              />
              <IconPicker
                onSelect={(v) => setDraft({ ...draft, icon: v.id })}
                selectedIcon={
                  projectIcons.find((i) => i.id === updateData.icon) ??
                  projectIcons[0]
                }
              />
              <View className="items-center">
                <Pressable
                  disabled={updating}
                  onPress={handleUpdate}
                  className="bg-accent active:opacity-80 rounded-card h-12 px-5 items-center justify-center"
                >
                  <Text weight="semibold" className="text-on-accent text-center">
                    Update
                  </Text>
                </Pressable>
              </View>
              </Group>
            ),
          }}
          more={{
            enabled: true,
            children: (
              <Group>
                <Pressable
                  onPress={handleDelete}
                  disabled={deleting}
                  className="rounded-card bg-surface flex-row gap-2 items-center py-2 active:opacity-60"
                >
                  <Trash2
                    size={20}
                    color={getColor("danger", theme === "dark")}
                  />
                  <Text className="text-danger">Delete</Text>
                </Pressable>
              </Group>
            ),
          }}
        />

        {isLoading ? (
          <ActivityIndicator className="mt-24" />
        ) : error && !area ? (
          <ErrorState
            message="We couldn't load this area."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : !area ? (
          <View className="mt-24 items-center gap-2">
            <Text weight="semibold" className="text-h1">
              Area not found
            </Text>
            <Text className="text-text-secondary text-body text-center">
              It may have been deleted.
            </Text>
          </View>
        ) : (
          <ScrollView
            className="mt-16"
            contentContainerStyle={{ paddingBottom: 48 }}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              entering={FadeInDown.duration(400)}
              className="flex-row gap-4 items-center"
            >
              <View
                style={{ backgroundColor: withOpacity(area.color, 0.2) }}
                className="self-start rounded-card p-3"
              >
                <Icon color={area.color} size={36} />
              </View>
              <Text weight="bold" className="text-display">
                {area.name}
              </Text>
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(60).duration(400)}>
              <Text className="text-text-secondary text-body mt-3">
                {subtitle}
              </Text>
            </Animated.View>

            {projects.length > 0 && (
              <Animated.View
                entering={FadeInDown.delay(120).duration(400)}
                className="mt-8"
              >
                <Text weight="semibold" className="text-h2 mb-3">
                  Projects
                </Text>
                <View className="gap-3">
                  {projects.map((project, index) => (
                    <Animated.View key={project.id} entering={FadeInDown.delay(180 + index * 50).duration(400)}>
                    <Pressable
                      onPress={() => router.push(`/(tabs)/profile/projects/${project.id}`)}
                      className="rounded-card border border-border bg-surface p-4 active:opacity-60"
                    >
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center gap-3 flex-1">
                          <View
                            className="w-1.5 h-6 rounded-pill"
                            style={{ backgroundColor: project.color }}
                          />
                          <Text weight="semibold" className="text-h2 flex-1">
                            {project.title}
                          </Text>
                        </View>
                        <Text className="text-text-secondary text-caption">
                          {project.areaName ?? area.name}
                        </Text>
                      </View>
                      <View className="mt-4">
                        <SegmentedProgress
                          value={project.done ?? 0}
                          total={project.total ?? 0}
                          segments={project.total ?? 0}
                          color={project.color}
                        />
                      </View>
                      <Text className="text-text-secondary text-caption mt-2">
                        {project.done ?? 0} of {project.total ?? 0} done
                      </Text>
                    </Pressable>
                  </Animated.View>
                  ))}
                </View>
              </Animated.View>
            )}

            {tasks.length > 0 && (
              <Animated.View
                entering={FadeInDown.delay(260).duration(400)}
                className="mt-8"
              >
                <View className="flex-row items-center justify-between mb-3">
                  <Text weight="semibold" className="text-h2">
                    {offline ? "Tasks" : "Not in a project"}
                  </Text>
                  <Text
                    weight="semibold"
                    className="text-text-secondary text-caption"
                  >
                    {tasks.length}
                  </Text>
                </View>
                <View className="gap-3">
                  {tasks.map((task, index) => (
                    <Animated.View
                      key={task.id}
                      entering={FadeInDown.delay(320 + index * 40).duration(400)}
                    >
                      <AreaTaskRow task={task} color={area.color} />
                    </Animated.View>
                  ))}
                </View>
              </Animated.View>
            )}

            {offline && areaEvents.length > 0 ? (
              <RelatedSection
                title="Events"
                count={areaEvents.length}
                delay={300}
              >
                {areaEvents.map((event, index) => (
                  <RelatedRow
                    key={event.id}
                    icon={CalendarClock}
                    color={getColor("event", isDark)}
                    title={event.title}
                    subtitle={`${formatEventDayLabel(event.date)} · ${formatEventTime(event)}`}
                    onPress={() =>
                      router.push(`/(tabs)/events/${event.id}` as any)
                    }
                    isLast={index === areaEvents.length - 1}
                  />
                ))}
              </RelatedSection>
            ) : null}

            {offline && areaReminders.length > 0 ? (
              <RelatedSection
                title="Reminders"
                count={areaReminders.length}
                delay={340}
              >
                {areaReminders.map((reminder, index) => (
                  <RelatedRow
                    key={reminder.id}
                    icon={Bell}
                    color={getColor("reminder", isDark)}
                    title={reminder.title}
                    subtitle={
                      reminder.completed
                        ? "Completed"
                        : reminderSubtitle(reminder)
                    }
                    onPress={() =>
                      router.push(
                        `/(tabs)/profile/reminders/${reminder.id}` as any,
                      )
                    }
                    isLast={index === areaReminders.length - 1}
                  />
                ))}
              </RelatedSection>
            ) : null}

            {offline && areaHabits.length > 0 ? (
              <RelatedSection
                title="Habits"
                count={areaHabits.length}
                delay={380}
              >
                {areaHabits.map((habit, index) => (
                  <RelatedRow
                    key={habit.id}
                    icon={Repeat}
                    color={getColor("habit", isDark)}
                    title={habit.title}
                    subtitle={frequencyLabel(habit.frequency)}
                    onPress={() =>
                      router.push(
                        `/(tabs)/profile/habits/${habit.id}` as any,
                      )
                    }
                    isLast={index === areaHabits.length - 1}
                  />
                ))}
              </RelatedSection>
            ) : null}

            {offline && areaGoals.length > 0 ? (
              <RelatedSection
                title="Goals"
                count={areaGoals.length}
                delay={420}
              >
                {areaGoals.map((goal, index) => (
                  <RelatedRow
                    key={goal.id}
                    icon={Target}
                    color={getColor("goal", isDark)}
                    title={goal.title}
                    subtitle={`${goalProgressLabel(goal)} · ${formatGoalListDeadline(goal.deadline)}`}
                    onPress={() =>
                      router.push(`/(tabs)/profile/goals/${goal.id}` as any)
                    }
                    isLast={index === areaGoals.length - 1}
                  />
                ))}
              </RelatedSection>
            ) : null}

            {areaNotes.length > 0 && (
              <Animated.View
                entering={FadeInDown.delay(460).duration(400)}
                className="mt-8"
              >
                <View className="flex-row items-center justify-between mb-3">
                  <Text weight="semibold" className="text-h2">
                    Notes
                  </Text>
                  <Text
                    weight="semibold"
                    className="text-text-secondary text-caption"
                  >
                    {areaNotes.length}
                  </Text>
                </View>
                <View className="gap-3">
                  {areaNotes.map((note, index) => (
                    <Animated.View
                      key={note.id}
                      entering={FadeInDown.delay(340 + index * 40).duration(400)}
                    >
                      <Pressable
                        onPress={() =>
                          router.push(
                            `/(tabs)/profile/notes/${note.id}` as any,
                          )
                        }
                        className="rounded-card border border-border bg-surface p-4 active:opacity-60"
                      >
                        <View className="flex-row items-start gap-3">
                          <View
                            className="rounded-card p-2"
                            style={{
                              backgroundColor: withOpacity(area.color, 0.2),
                            }}
                          >
                            <FileText size={18} color={area.color} />
                          </View>
                          <View className="flex-1">
                            <Text weight="semibold" className="text-body">
                              {note.title}
                            </Text>
                            {notePreview(note.content) ? (
                              <Text
                                className="text-text-secondary text-caption mt-1"
                                numberOfLines={2}
                              >
                                {notePreview(note.content)}
                              </Text>
                            ) : null}
                            <Text className="text-text-secondary text-micro mt-1">
                              {formatEditedLabel(note.updatedAt)}
                            </Text>
                          </View>
                        </View>
                      </Pressable>
                    </Animated.View>
                  ))}
                </View>
              </Animated.View>
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
