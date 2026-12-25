import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  TouchableWithoutFeedback,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealSide, revealUp } from "@/utils/animations";
import { useQuery } from "urql";
import { Search, X } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import AddButton from "@/components/layout/AddButton";
import { Chip } from "@/components/ui/Chips";
import TaskRow from "@/components/tasks/TaskRow";
import TaskFilterModal from "@/components/tasks/TaskFilterModal";
import { TasksQuery, type Task } from "@/api/task";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTaskNotificationSync } from "@/hooks/useTaskNotificationSync";
import { getColor } from "@/data/colors";
import {
  createDefaultTaskFilters,
  getProjectFilterOptions,
  getTagFilterOptions,
  groupTasks,
  hasActiveFilterChips,
  isDefaultTaskFilters,
  TASK_FILTERS,
  type TaskFilters,
  type TaskViewFilter,
} from "@/utils/taskGroups";

const EMPTY_TASKS: Task[] = [];

function ActiveFilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  const colorScheme = useColorScheme();
  const accentColor = getColor("accent", colorScheme === "dark");

  return (
    <Pressable
      onPress={onRemove}
      className="flex-row items-center gap-1.5 h-8 px-3 rounded-chip bg-accent/10 active:opacity-70"
    >
      <X size={14} color={accentColor} />
      <Text weight="semibold" className="text-caption text-accent">
        {label}
      </Text>
    </Pressable>
  );
}

export default function Tasks() {
  const [filtersModalOpen, setFiltersModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<TaskViewFilter>("all");
  const [filters, setFilters] = useState<TaskFilters>(() =>
    createDefaultTaskFilters(),
  );
  const [{ data, error, fetching }, reexecute] = useQuery<{ tasks: Task[] }>({
    query: TasksQuery,
    requestPolicy: "network-only",
  });
  const colorScheme = useColorScheme();

  useFocusRefresh(reexecute);
  useTaskNotificationSync(data?.tasks);

  const tasks = data?.tasks;
  const isLoading = fetching && !data;
  const searchTerm = search.trim().toLowerCase();
  const filteredTasks = useMemo(() => {
    const all = tasks ?? [];
    if (!searchTerm) return all;
    return all.filter((task) => {
      const haystack = [
        task.title,
        task.note ?? "",
        task.project?.title ?? "",
        task.area?.name ?? "",
        ...(task.tags ?? []).map((tag) => tag.name),
      ];
      return haystack.some((value) =>
        value.toLowerCase().includes(searchTerm),
      );
    });
  }, [tasks, searchTerm]);

  const sections = useMemo(
    () => groupTasks(filteredTasks, view, filters),
    [filteredTasks, view, filters],
  );

  const projectOptions = useMemo(() => getProjectFilterOptions(tasks), [tasks]);
  const tagOptions = useMemo(() => getTagFilterOptions(tasks), [tasks]);
  const projectNames = useMemo(
    () => new Map(projectOptions.map((project) => [project.id, project.title])),
    [projectOptions],
  );
  const tagNames = useMemo(
    () => new Map(tagOptions.map((tag) => [tag.id, tag.name])),
    [tagOptions],
  );

  const activeChipFilters = hasActiveFilterChips(filters);
  const filtersDefault = isDefaultTaskFilters(filters);
  const priorityLabel = useMemo(
    () =>
      [...filters.priorities]
        .sort((a, b) => a - b)
        .map((priority) => `P${priority}`)
        .join(", "),
    [filters.priorities],
  );
  const matchingCount = useMemo(
    () => sections.reduce((count, section) => count + section.items.length, 0),
    [sections],
  );

  const handleApplyFilters = useCallback((nextFilters: TaskFilters) => {
    setFilters(nextFilters);
    setFiltersModalOpen(false);
  }, []);

  const handleCloseFilters = useCallback(() => {
    setFiltersModalOpen(false);
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(createDefaultTaskFilters());
    setView("all");
  }, []);

  const hasAnyFilters = !filtersDefault || view !== "all";
  const hasQuery = Boolean(searchTerm);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <AddButton />

          <Header
            title="Tasks"
            back={false}
            filter={{
              enabled: true,
              fn: () => setFiltersModalOpen(true),
              badge: !filtersDefault,
            }}
          />

          <Animated.View entering={revealUp(60)}>
            <Input
              placeholder="Search tasks"
              className="mt-4"
              icon={Search}
              value={search}
              onChangeText={setSearch}
            />
          </Animated.View>

          <Animated.View
            entering={revealSide(100, "right")}
            className="mt-3"
          >
            {activeChipFilters ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, alignItems: "center" }}
              >
                {filters.priorities.length > 0 ? (
                  <ActiveFilterChip
                    label={priorityLabel}
                    onRemove={() =>
                      setFilters((prev) => ({ ...prev, priorities: [] }))
                    }
                  />
                ) : null}
                {filters.projectIds.map((projectId) => (
                  <ActiveFilterChip
                    key={projectId}
                    label={projectNames.get(projectId) ?? "Project"}
                    onRemove={() =>
                      setFilters((prev) => ({
                        ...prev,
                        projectIds: prev.projectIds.filter(
                          (id) => id !== projectId,
                        ),
                      }))
                    }
                  />
                ))}
                {filters.tagIds.map((tagId) => (
                  <ActiveFilterChip
                    key={tagId}
                    label={`#${tagNames.get(tagId) ?? "tag"}`}
                    onRemove={() =>
                      setFilters((prev) => ({
                        ...prev,
                        tagIds: prev.tagIds.filter((id) => id !== tagId),
                      }))
                    }
                  />
                ))}
                <Pressable
                  onPress={handleClearFilters}
                  hitSlop={8}
                  className="px-1 active:opacity-60"
                >
                  <Text weight="semibold" className="text-body text-accent">
                    Clear
                  </Text>
                </Pressable>
              </ScrollView>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {TASK_FILTERS.map((item) => (
                  <Chip
                    key={item.id}
                    label={item.label}
                    selected={view === item.id}
                    onPress={() => setView(item.id)}
                  />
                ))}
              </ScrollView>
            )}
          </Animated.View>

          {!filtersDefault ? (
            <Text className="text-caption text-text-secondary mt-2">
              {matchingCount} of {tasks?.length ?? 0} tasks
            </Text>
          ) : null}

          {isLoading ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator
                color={getColor("accent", colorScheme === "dark")}
              />
            </View>
          ) : error && !data ? (
            <ErrorState
              message="We couldn't load your tasks."
              onRetry={() => reexecute({ requestPolicy: "network-only" })}
            />
          ) : (
            <ScrollView
              alwaysBounceVertical
              overScrollMode="always"
              keyboardShouldPersistTaps="handled"
              style={{ flex: 1 }}
              contentContainerStyle={{ flexGrow: 1, paddingBottom: 96 }}
              showsVerticalScrollIndicator={false}
              className="mt-4"
            >
              {sections.length === 0 ? (
                <View className="flex-1 items-center justify-center py-20">
                  <Text className="text-h2 text-text-secondary">
                    {hasQuery
                      ? "No tasks match your search"
                      : hasAnyFilters
                        ? "No tasks match your filters"
                        : "No tasks yet"}
                  </Text>
                  {!hasAnyFilters && !hasQuery ? (
                    <Text className="text-body text-text-secondary mt-1">
                      Tap + to create your first task
                    </Text>
                  ) : null}
                </View>
              ) : (
                sections.map((section) => (
                  <Animated.View
                    key={section.title || "all"}
                    entering={revealSide(80, "left")}
                    className="mb-4"
                  >
                    {section.title ? (
                      <View className="flex-row items-center justify-between mb-1">
                        <Text
                          weight="semibold"
                          className="text-h2 text-text-primary"
                        >
                          {section.title}
                        </Text>
                        <Text className="text-body text-text-secondary">
                          {section.items.length}
                        </Text>
                      </View>
                    ) : null}
                    {section.items.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        reexecute={reexecute}
                        typeOfDateFormat={section.format}
                      />
                    ))}
                  </Animated.View>
                ))
              )}
            </ScrollView>
          )}
        </View>

        {filtersModalOpen ? (
          <TaskFilterModal
            visible
            tasks={tasks ?? EMPTY_TASKS}
            view={view}
            filters={filters}
            onApply={handleApplyFilters}
            onClose={handleCloseFilters}
          />
        ) : null}
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
