import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { gql, useQuery } from "urql";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Folder,
  Repeat,
  Search,
  Target,
  X,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  hasActiveGlobalFilters,
  useGlobalFilterStore,
  type GlobalFilters,
} from "@/store/filters";

const GlobalSearchQuery = gql`
  query GlobalSearch {
    tasks {
      id
      title
      note
      dueAt
      priority
      completed
      projectId
      project {
        id
        title
        color
      }
      area {
        id
        name
        color
      }
      tags {
        id
        name
      }
    }
    events {
      id
      title
      note
      date
      startTime
      allDay
      location
      projectId
      project {
        id
        title
        color
      }
    }
    notes {
      id
      title
      content
      updatedAt
      createdAt
      area {
        id
        name
        color
      }
    }
    projects {
      id
      title
      desc
      color
      status
      dueAt
      area {
        id
        name
        color
      }
    }
    reminders {
      id
      title
      note
      remindAt
      completed
      projectId
      project {
        id
        title
        color
      }
    }
    habits {
      id
      title
      icon
      frequency
      area {
        id
        name
        color
      }
    }
    goals {
      id
      title
      note
      deadline
      targetValue
      currentValue
      projectId
      project {
        id
        title
        color
      }
    }
  }
`;

const RECENT_KEY = "global-search-recent";

type SearchResult = {
  key: string;
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  route: string;
  color: string;
  Icon: LucideIcon;
  searchable: string;
  date: string | null;
  completed?: boolean;
  priority?: number;
  projectId?: string | null;
  tagIds?: string[];
};

function dateKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "No date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No date";
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function matchesFilters(item: SearchResult, filters: GlobalFilters): boolean {
  if (!filters.types.includes(item.kind as any)) return false;

  if (filters.statuses.length > 0) {
    if (item.completed === undefined) return false;
    const status = item.completed ? "completed" : "open";
    if (!filters.statuses.includes(status)) return false;
  }

  if (filters.priorities.length > 0) {
    if (
      item.priority === undefined ||
      !filters.priorities.includes(item.priority)
    ) {
      return false;
    }
  }

  if (filters.projectIds.length > 0) {
    if (!item.projectId || !filters.projectIds.includes(item.projectId)) {
      return false;
    }
  }

  if (filters.tagIds.length > 0) {
    if (
      !item.tagIds?.some((tagId) => filters.tagIds.includes(tagId))
    ) {
      return false;
    }
  }

  if (filters.dateFrom || filters.dateTo) {
    const key = item.date ? dateKey(item.date) : null;
    if (!key) return false;
    if (filters.dateFrom && key < filters.dateFrom) return false;
    if (filters.dateTo && key > filters.dateTo) return false;
  }

  return true;
}

function ResultRow({
  item,
  onPress,
}: {
  item: SearchResult;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 px-4 py-3.5 active:opacity-60"
    >
      <View
        className="w-9 h-9 rounded-card items-center justify-center"
        style={{ backgroundColor: withOpacity(item.color, 0.14) }}
      >
        <item.Icon size={18} color={item.color} />
      </View>
      <View className="flex-1">
        <Text
          weight="semibold"
          className="text-body text-text-primary"
          numberOfLines={1}
        >
          {item.title}
        </Text>
        {item.subtitle ? (
          <Text
            className="text-caption text-text-secondary mt-0.5"
            numberOfLines={1}
          >
            {item.subtitle}
          </Text>
        ) : null}
      </View>
      <Text className="text-caption text-text-secondary">
        {item.date ? formatDate(item.date) : ""}
      </Text>
    </Pressable>
  );
}

export default function SearchScreen() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const secondary = getColor("textSecondary", isDark);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const filters = useGlobalFilterStore((state) => state.filters);
  const [{ data, error, fetching }, reexecute] = useQuery({
    query: GlobalSearchQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  useEffect(() => {
    AsyncStorage.getItem(RECENT_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecent(parsed.filter((item) => typeof item === "string"));
        }
      })
      .catch(() => undefined);
  }, []);

  const allItems = useMemo<SearchResult[]>(() => {
    if (!data) return [];
    const colors = {
      task: getColor("task", isDark),
      event: getColor("event", isDark),
      note: getColor("note", isDark),
      project: getColor("accent", isDark),
      reminder: getColor("reminder", isDark),
      habit: getColor("habit", isDark),
      goal: getColor("goal", isDark),
    };
    return [
      ...(data.tasks ?? []).map((task: any) => ({
        key: `task-${task.id}`,
        id: task.id,
        kind: "task",
        title: task.title,
        subtitle: [
          task.note,
          task.project?.title ?? task.area?.name,
          ...(task.tags ?? []).map((tag: any) => `#${tag.name}`),
        ]
          .filter(Boolean)
          .join(" · "),
        route: `/task/${task.id}`,
        color: colors.task,
        Icon: CheckCircle2,
        searchable: [
          task.title,
          task.note ?? "",
          task.project?.title ?? "",
          task.area?.name ?? "",
          ...(task.tags ?? []).map((tag: any) => tag.name),
        ]
          .join(" ")
          .toLowerCase(),
        date: task.dueAt,
        completed: task.completed,
        priority: task.priority ?? 3,
        projectId: task.projectId ?? task.project?.id,
        tagIds: (task.tags ?? []).map((tag: any) => tag.id),
      })),
      ...(data.events ?? []).map((event: any) => ({
        key: `event-${event.id}`,
        id: event.id,
        kind: "event",
        title: event.title,
        subtitle: [
          event.location,
          event.project?.title,
          event.allDay ? "All day" : event.startTime,
        ]
          .filter(Boolean)
          .join(" · "),
        route: `/event/${event.id}`,
        color: colors.event,
        Icon: Calendar,
        searchable: [
          event.title,
          event.note ?? "",
          event.location ?? "",
          event.project?.title ?? "",
        ]
          .join(" ")
          .toLowerCase(),
        date: event.date,
        projectId: event.projectId ?? event.project?.id,
      })),
      ...(data.notes ?? []).map((note: any) => ({
        key: `note-${note.id}`,
        id: note.id,
        kind: "note",
        title: note.title,
        subtitle: [note.area?.name, note.content].filter(Boolean).join(" · "),
        route: `/(tabs)/profile/notes/${note.id}`,
        color: colors.note,
        Icon: FileText,
        searchable: [note.title, note.content ?? "", note.area?.name ?? ""]
          .join(" ")
          .toLowerCase(),
        date: note.updatedAt ?? note.createdAt,
      })),
      ...(data.projects ?? []).map((project: any) => ({
        key: `project-${project.id}`,
        id: project.id,
        kind: "project",
        title: project.title,
        subtitle: [project.desc, project.area?.name].filter(Boolean).join(" · "),
        route: `/(tabs)/profile/projects/${project.id}`,
        color: project.color,
        Icon: Folder,
        searchable: [project.title, project.desc ?? "", project.area?.name ?? ""]
          .join(" ")
          .toLowerCase(),
        date: project.dueAt,
        completed: project.status === "completed",
      })),
      ...(data.reminders ?? []).map((reminder: any) => ({
        key: `reminder-${reminder.id}`,
        id: reminder.id,
        kind: "reminder",
        title: reminder.title,
        subtitle: [reminder.note, reminder.project?.title]
          .filter(Boolean)
          .join(" · "),
        route: `/reminder/${reminder.id}`,
        color: colors.reminder,
        Icon: Bell,
        searchable: [
          reminder.title,
          reminder.note ?? "",
          reminder.project?.title ?? "",
        ]
          .join(" ")
          .toLowerCase(),
        date: reminder.remindAt,
        completed: reminder.completed,
        projectId: reminder.projectId ?? reminder.project?.id,
      })),
      ...(data.habits ?? []).map((habit: any) => ({
        key: `habit-${habit.id}`,
        id: habit.id,
        kind: "habit",
        title: habit.title,
        subtitle: [habit.frequency, habit.area?.name].filter(Boolean).join(" · "),
        route: `/(tabs)/profile/habits/${habit.id}`,
        color: colors.habit,
        Icon: Repeat,
        searchable: [habit.title, habit.area?.name ?? ""].join(" ").toLowerCase(),
        date: null,
      })),
      ...(data.goals ?? []).map((goal: any) => ({
        key: `goal-${goal.id}`,
        id: goal.id,
        kind: "goal",
        title: goal.title,
        subtitle: [goal.project?.title, `${goal.currentValue}/${goal.targetValue}`]
          .filter(Boolean)
          .join(" · "),
        route: `/(tabs)/profile/goals/${goal.id}`,
        color: colors.goal,
        Icon: Target,
        searchable: [goal.title, goal.note ?? "", goal.project?.title ?? ""]
          .join(" ")
          .toLowerCase(),
        date: goal.deadline,
        completed: goal.currentValue >= goal.targetValue,
        projectId: goal.projectId ?? goal.project?.id,
      })),
    ];
  }, [data, isDark]);

  const term = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!term) return [];
    return allItems.filter(
      (item) =>
        item.searchable.includes(term) && matchesFilters(item, filters),
    );
  }, [allItems, term, filters]);

  const saveRecent = async (value: string) => {
    const next = [value, ...recent.filter((item) => item !== value)].slice(
      0,
      8,
    );
    setRecent(next);
    try {
      await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore storage failures
    }
  };

  const openResult = (item: SearchResult) => {
    if (term) saveRecent(query.trim());
    router.push(item.route as any);
  };

  const filterActive = hasActiveGlobalFilters(filters);


  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          title="Search"
          onBack={() => router.back()}
          filter={{
            enabled: true,
            fn: () => router.push("/(modals)/filters"),
            active: filterActive,
            badge: filterActive,
          }}
        />

        <View className="mt-5">
          <Input
            placeholder="Search everything"
            icon={Search}
            value={query}
            onChangeText={setQuery}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={() => {
              if (query.trim()) saveRecent(query.trim());
            }}
          />
        </View>

        {!term ? (
          <ScrollView
            className="flex-1 mt-6"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 32 }}
          >
            <View className="flex-row items-center justify-between mb-3">
              <Text weight="semibold" className="text-h2 text-text-primary">
                Recent searches
              </Text>
              {recent.length > 0 ? (
                <Pressable
                  onPress={() => {
                    setRecent([]);
                    AsyncStorage.setItem(RECENT_KEY, "[]").catch(() => undefined);
                  }}
                  className="active:opacity-60"
                >
                  <Text className="text-caption text-accent">Clear</Text>
                </Pressable>
              ) : null}
            </View>
            {recent.length === 0 ? (
              <View className="items-center py-14">
                <View
                  className="w-14 h-14 rounded-pill items-center justify-center"
                  style={{ backgroundColor: withOpacity(accent, 0.12) }}
                >
                  <Search size={24} color={accent} />
                </View>
                <Text className="text-body text-text-secondary mt-4 text-center">
                  Search tasks, events, notes, projects,
                  {"\n"}reminders, habits and goals.
                </Text>
              </View>
            ) : (
              <View className="bg-surface border border-border rounded-card overflow-hidden">
                {recent.map((item, index) => (
                  <View key={item}>
                    <Pressable
                      onPress={() => setQuery(item)}
                      className="flex-row items-center gap-3 px-4 py-3.5 active:opacity-60"
                    >
                      <Clock size={18} color={secondary} />
                      <Text className="text-body text-text-primary flex-1">
                        {item}
                      </Text>
                      <X size={16} color={secondary} />
                    </Pressable>
                    {index !== recent.length - 1 ? (
                      <View className="h-px bg-border ml-12" />
                    ) : null}
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        ) : error && !data ? (
          <ErrorState
            message="We couldn't search right now."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : fetching && !data ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={accent} />
          </View>
        ) : (
          <ScrollView
            className="flex-1 mt-5"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 32 }}
          >
            <Text className="text-caption text-text-secondary mb-3">
              {results.length} {results.length === 1 ? "result" : "results"}
              {filterActive ? " with filters" : ""}
            </Text>
            {results.length === 0 ? (
              <View className="items-center py-16">
                <Text weight="semibold" className="text-h2 text-text-primary">
                  No results
                </Text>
                <Text className="text-body text-text-secondary mt-1 text-center">
                  Try a different keyword or clear some filters.
                </Text>
              </View>
            ) : (
              <View className="bg-surface border border-border rounded-card overflow-hidden">
                {results.map((item, index) => (
                  <View key={item.key}>
                    <ResultRow
                      item={item}
                      onPress={() => openResult(item)}
                    />
                    {index !== results.length - 1 ? (
                      <View className="h-px bg-border ml-16" />
                    ) : null}
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
