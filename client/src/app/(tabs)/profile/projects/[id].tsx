import { Bell, CalendarClock, Check, Target, TrashIcon } from "lucide-react-native";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { gql, useMutation, useQuery } from "urql";

import SegmentedProgress from "@/components/ui/SegmentedProgress";
import { Chip } from "@/components/ui/Chips";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { toast } from "@/components/ui/Toast";
import { closePopups, Group, Header } from "@/components";
import {
  RelatedRow,
  RelatedSection,
} from "@/components/profile/RelatedSection";
import { EventsQuery, type Event } from "@/api/event";
import { GoalsQuery, type Goal } from "@/api/goal";
import { RemindersQuery, type Reminder } from "@/api/reminder";
import { palette } from "@/data";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { isLocalMode } from "@/local/mode";
import { formatEventDayLabel, formatEventTime } from "@/utils/events";
import { formatGoalListDeadline, goalProgressLabel } from "@/utils/goals";
import { reminderSubtitle } from "@/utils/reminders";

const ProjectQuery = gql`
  query Project($id: ID!) {
    project(id: $id) {
      id
      title
      color
      area {
        name
      }
      done
      total
      tasks {
        id
        title
        dueAt
        completed
      }
    }
  }
`;

type ProjectTask = {
  id: string;
  title: string;
  dueAt: string | null;
  completed: boolean;
};

type ProjectData = {
  project: {
    id: string;
    title: string;
    color: string;
    done: number;
    total: number;
    area?: { name: string } | null;
    tasks: ProjectTask[];
  } | null;
};

function formatDue(dueAt: string | null) {
  if (!dueAt) return "No date";
  const date = new Date(dueAt);
  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetStart = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const diffDays = Math.round(
    (targetStart.getTime() - dayStart.getTime()) / 86400000,
  );
  const time = date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (diffDays === 0) return `Today, ${time}`;
  if (diffDays === 1) return `Tomorrow, ${time}`;
  if (diffDays > 1 && diffDays < 7) return "Next week";
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default function Project() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [filter, setFilter] = useState<"all" | "tasks">("all");
  const offline = isLocalMode();
  const [{ data, error, fetching }, reexecute] = useQuery<ProjectData>({
    query: ProjectQuery,
    variables: { id },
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
  const [{ data: goalsData }, reexecuteGoals] = useQuery<{ goals: Goal[] }>({
    query: GoalsQuery,
    pause: !offline,
    requestPolicy: "network-only",
  });
  const refresh = useCallback(() => {
    reexecute({ requestPolicy: "network-only" });
    if (!offline) return;
    reexecuteEvents({ requestPolicy: "network-only" });
    reexecuteReminders({ requestPolicy: "network-only" });
    reexecuteGoals({ requestPolicy: "network-only" });
  }, [offline, reexecute, reexecuteEvents, reexecuteGoals, reexecuteReminders]);
  useFocusRefresh(refresh);
  const [, deleteProject] = useMutation(gql`
    mutation Project($id: ID!) {
      deleteProject(id: $id)
    }
  `);
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? palette.dark : palette.light;
  const project = data?.project;
  const tasks = (project?.tasks ?? [])
    .slice()
    .sort((a, b) => Number(a.completed) - Number(b.completed));
  const events = offline
    ? (eventsData?.events ?? [])
        .filter((event) => event.projectId === id)
        .sort((a, b) =>
          `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`),
        )
    : [];
  const reminders = offline
    ? (remindersData?.reminders ?? [])
        .filter((reminder) => reminder.projectId === id)
        .sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return a.remindAt.localeCompare(b.remindAt);
        })
    : [];
  const goals = offline
    ? (goalsData?.goals ?? []).filter((goal) => goal.projectId === id)
    : [];

  const handleDelete = () => {
    closePopups();
    Alert.alert(
      "Delete project",
      "This project and its tasks will be permanently deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const result = await deleteProject({ id });
            if (result.error || !result.data?.deleteProject) {
              toast(result.error?.message ?? "Could not delete project.");
              return;
            }
            toast("Project deleted");
            router.back();
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          edit={{
            enabled: Boolean(project),
            fn: () =>
              router.push({
                pathname: "/(modals)/add-project",
                params: { id: project?.id ?? "" },
              } as any),
          }}
          more={{
            enabled: true,
            children: (
              <Group>
                <Pressable
                  onPress={handleDelete}
                  className="flex-row gap-3 rounded-button"
                >
                  <TrashIcon size={20} color={colors.danger} />
                  <Text className="text-danger">Delete</Text>
                </Pressable>
              </Group>
            ),
          }}
        />

        {fetching && !project ? (
          <ActivityIndicator className="mt-24" />
        ) : error && !project ? (
          <ErrorState
            message="We couldn't load this project."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : !project ? (
          <View className="mt-24 items-center gap-2">
            <Text weight="semibold" className="text-h1">
              Project not found
            </Text>
            <Text className="text-text-secondary text-body text-center">
              It may have been deleted.
            </Text>
          </View>
        ) : (
          <ScrollView
            className="mt-6"
            contentContainerStyle={{ paddingBottom: 48 }}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              entering={FadeInDown.duration(400)}
              className="flex-row items-center gap-3"
            >
              <View
                className="w-2 h-12 rounded-xs"
                style={{ backgroundColor: project.color }}
              />
              <Text
                weight="bold"
                className="text-display text-text-primary flex-1"
                numberOfLines={1}
              >
                {project.title}
              </Text>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(60).duration(400)}>
              <View className="mt-5">
                <SegmentedProgress
                  value={
                    project.done ?? tasks.filter((t) => t.completed).length
                  }
                  total={project.total ?? tasks.length}
                  segments={Math.max(1, project.total ?? tasks.length)}
                  color={project.color}
                />
              </View>
              <View className="flex-row items-center justify-between mt-3">
                <Text className="text-text-secondary text-body">
                  {project.done ?? tasks.filter((t) => t.completed).length} of{" "}
                  {project.total ?? tasks.length} done
                </Text>
                {project.area?.name && (
                  <Text className="text-text-secondary text-body">
                    Area: {project.area.name}
                  </Text>
                )}
              </View>
            </Animated.View>

            <Animated.View
              entering={FadeInDown.delay(120).duration(400)}
              className="flex-row gap-2 mt-5"
            >
              <Chip
                label="All"
                selected={filter === "all"}
                onPress={() => setFilter("all")}
              />
              <Chip
                label="Tasks"
                selected={filter === "tasks"}
                onPress={() => setFilter("tasks")}
              />
            </Animated.View>

            {filter === "all" || filter === "tasks" ? (
            <Animated.View
              entering={FadeInDown.delay(180).duration(400)}
              className="mt-4 bg-surface border border-border rounded-card overflow-hidden"
            >
              {tasks.length ? (
                tasks.map((task, index) => (
                  <View key={task.id}>
                    <View className="flex-row items-center gap-4 px-4 py-4">
                      <View
                        className="w-5 h-5 rounded-pill border-2 items-center justify-center"
                        style={{
                          borderColor: project.color,
                          backgroundColor: task.completed
                            ? project.color
                            : "transparent",
                        }}
                      >
                        {task.completed && <Check size={12} color="#FFFFFF" />}
                      </View>
                      <View className="flex-1">
                        <Text className="text-body text-text-primary">
                          {task.title}
                        </Text>
                        <Text className="text-text-secondary text-body mt-0.5">
                          {formatDue(task.dueAt)}
                        </Text>
                      </View>
                    </View>
                    {index !== tasks.length - 1 && (
                      <View className="h-px bg-border ml-12" />
                    )}
                  </View>
                ))
              ) : (
                <Text className="text-text-secondary text-body text-center py-10 px-4">
                  There are no tasks in this project
                </Text>
              )}
            </Animated.View>
            ) : null}

            {offline && filter === "all" && events.length > 0 ? (
              <RelatedSection
                title="Events"
                count={events.length}
                delay={220}
              >
                {events.map((event, index) => (
                  <RelatedRow
                    key={event.id}
                    icon={CalendarClock}
                    color={colors.event}
                    title={event.title}
                    subtitle={`${formatEventDayLabel(event.date)} · ${formatEventTime(event)}`}
                    onPress={() =>
                      router.push(`/(tabs)/events/${event.id}` as any)
                    }
                    isLast={index === events.length - 1}
                  />
                ))}
              </RelatedSection>
            ) : null}

            {offline && filter === "all" && reminders.length > 0 ? (
              <RelatedSection
                title="Reminders"
                count={reminders.length}
                delay={260}
              >
                {reminders.map((reminder, index) => (
                  <RelatedRow
                    key={reminder.id}
                    icon={Bell}
                    color={colors.reminder}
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
                    isLast={index === reminders.length - 1}
                  />
                ))}
              </RelatedSection>
            ) : null}

            {offline && filter === "all" && goals.length > 0 ? (
              <RelatedSection
                title="Goals"
                count={goals.length}
                delay={300}
              >
                {goals.map((goal, index) => (
                  <RelatedRow
                    key={goal.id}
                    icon={Target}
                    color={colors.goal}
                    title={goal.title}
                    subtitle={`${goalProgressLabel(goal)} · ${formatGoalListDeadline(goal.deadline)}`}
                    onPress={() =>
                      router.push(`/(tabs)/profile/goals/${goal.id}` as any)
                    }
                    isLast={index === goals.length - 1}
                  />
                ))}
              </RelatedSection>
            ) : null}

            <View className="flex-row justify-center gap-5 mt-6">
              <View className="flex-row items-center gap-1.5">
                <View
                  className="w-3 h-3 rounded-pill border-2"
                  style={{ borderColor: project.color }}
                />
                <Text className="text-text-secondary text-caption">Task</Text>
              </View>
            </View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
