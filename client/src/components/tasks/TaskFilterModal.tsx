import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlarmClock, CheckCircle2, Flag } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import Text from "@/components/ui/Text";
import Switch from "@/components/ui/Switch";
import { Task } from "@/api/task";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  cloneTaskFilters,
  countMatchingTasks,
  createDefaultTaskFilters,
  getProjectFilterOptions,
  getTagFilterOptions,
  type TaskViewFilter,
  type TaskFilters,
  type TaskGroupBy,
  type TaskSortBy,
} from "@/utils/taskGroups";

const SORT_OPTIONS: { id: TaskSortBy; label: string }[] = [
  { id: "dueAt", label: "Due date" },
  { id: "priority", label: "Priority" },
  { id: "createdAt", label: "Created" },
  { id: "title", label: "A to Z" },
];

const GROUP_OPTIONS: { id: TaskGroupBy; label: string }[] = [
  { id: "date", label: "Date" },
  { id: "project", label: "Project" },
  { id: "priority", label: "Priority" },
  { id: "none", label: "None" },
];

const PRIORITIES = [0, 1, 2, 3];

function toggleItem<T>(items: T[], value: T): T[] {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value];
}

function FilterChip({
  label,
  selected,
  onPress,
  icon: Icon,
  iconColor,
  dotColor,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: LucideIcon;
  iconColor?: string;
  dotColor?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center justify-center h-8 px-3 rounded-chip border active:opacity-70 ${
        selected ? "bg-accent border-accent" : "bg-surface border-border"
      }`}
    >
      {dotColor ? (
        <View
          className="mr-1.5 w-2 h-2 rounded-pill"
          style={{ backgroundColor: dotColor }}
        />
      ) : null}
      {Icon ? (
        <Icon
          size={14}
          color={selected ? "#FFFFFF" : (iconColor ?? "#9CA3AF")}
          className="mr-1.5"
        />
      ) : null}
      <Text
        weight="semibold"
        className={`text-caption ${
          selected ? "text-on-accent" : "text-text-primary"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text
      weight="semibold"
      className="text-caption text-text-secondary mb-2 mt-5"
    >
      {children}
    </Text>
  );
}

export default function TaskFilterModal({
  visible,
  tasks,
  view,
  filters,
  onApply,
  onClose,
}: {
  visible: boolean;
  tasks: Task[];
  view: TaskViewFilter;
  filters: TaskFilters;
  onApply: (filters: TaskFilters) => void;
  onClose: () => void;
}) {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [draft, setDraft] = useState(() => cloneTaskFilters(filters));

  const accentColor = getColor("accent", isDark);
  const secondaryColor = getColor("textSecondary", isDark);

  const projectOptions = useMemo(() => getProjectFilterOptions(tasks), [tasks]);
  const tagOptions = useMemo(() => getTagFilterOptions(tasks), [tasks]);
  const visibleCount = useMemo(
    () => countMatchingTasks(tasks, view, draft),
    [tasks, view, draft],
  );

  const togglePriority = (priority: number) => {
    setDraft((prev) => ({
      ...prev,
      priorities: toggleItem(prev.priorities, priority),
    }));
  };

  const toggleProject = (projectId: string) => {
    setDraft((prev) => ({
      ...prev,
      projectIds: toggleItem(prev.projectIds, projectId),
    }));
  };

  const toggleTag = (tagId: string) => {
    setDraft((prev) => ({
      ...prev,
      tagIds: toggleItem(prev.tagIds, tagId),
    }));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable onPress={onClose} className="flex-1 bg-overlay justify-end">
        <Pressable
          onPress={(event) => event.stopPropagation()}
          className="w-full"
        >
          <View
            className="bg-surface w-full rounded-t-sheet px-4 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
          >
            <View className="items-center mb-4">
              <View className="h-1 w-10 bg-border rounded-pill" />
            </View>

            <View className="flex-row items-center justify-between mb-4">
              <Text weight="semibold" className="text-h2 text-text-primary">
                Filter and sort
              </Text>
              <Pressable
                onPress={() => setDraft(createDefaultTaskFilters())}
                hitSlop={8}
                className="active:opacity-60"
              >
                <Text weight="semibold" className="text-accent text-body">
                  Reset
                </Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: height * 0.62 }}
              contentContainerStyle={{ paddingBottom: 12 }}
            >
              <Text
                weight="semibold"
                className="text-caption text-text-secondary mb-2"
              >
                Sort by
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {SORT_OPTIONS.map((option) => (
                  <FilterChip
                    key={option.id}
                    label={option.label}
                    selected={draft.sortBy === option.id}
                    onPress={() =>
                      setDraft((prev) => ({ ...prev, sortBy: option.id }))
                    }
                  />
                ))}
              </ScrollView>

              <SectionLabel>Group by</SectionLabel>
              <View className="flex-row bg-bg border border-border rounded-card p-1">
                {GROUP_OPTIONS.map((option) => {
                  const selected = draft.groupBy === option.id;
                  return (
                    <Pressable
                      key={option.id}
                      onPress={() =>
                        setDraft((prev) => ({ ...prev, groupBy: option.id }))
                      }
                      className={`flex-1 items-center justify-center h-8 rounded-chip active:opacity-70 ${
                        selected ? "bg-accent" : ""
                      }`}
                    >
                      <Text
                        weight="semibold"
                        className={`text-caption ${
                          selected ? "text-on-accent" : "text-text-secondary"
                        }`}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <SectionLabel>Priority</SectionLabel>
              <View className="flex-row flex-wrap gap-2">
                {PRIORITIES.map((priority) => (
                  <FilterChip
                    key={priority}
                    label={`P${priority}`}
                    icon={Flag}
                    iconColor={getColor(`p${priority}`, isDark)}
                    selected={draft.priorities.includes(priority)}
                    onPress={() => togglePriority(priority)}
                  />
                ))}
              </View>

              {projectOptions.length > 0 ? (
                <>
                  <SectionLabel>Project</SectionLabel>
                  <View className="flex-row flex-wrap gap-2">
                    {projectOptions.map((project) => (
                      <FilterChip
                        key={project.id}
                        label={project.title}
                        dotColor={project.color ?? accentColor}
                        selected={draft.projectIds.includes(project.id)}
                        onPress={() => toggleProject(project.id)}
                      />
                    ))}
                  </View>
                </>
              ) : null}

              {tagOptions.length > 0 ? (
                <>
                  <SectionLabel>Tags</SectionLabel>
                  <View className="flex-row flex-wrap gap-2">
                    {tagOptions.map((tag) => (
                      <FilterChip
                        key={tag.id}
                        label={`#${tag.name}`}
                        selected={draft.tagIds.includes(tag.id)}
                        onPress={() => toggleTag(tag.id)}
                      />
                    ))}
                  </View>
                </>
              ) : null}

              <View className="mt-5 bg-surface border border-border rounded-card overflow-hidden">
                <View className="flex-row items-center justify-between px-4 py-3">
                  <View className="flex-row items-center gap-3">
                    <CheckCircle2 size={20} color={secondaryColor} />
                    <Text className="text-body text-text-primary">
                      Show completed
                    </Text>
                  </View>
                  <Switch
                    value={draft.showCompleted}
                    onValueChange={(showCompleted) =>
                      setDraft((prev) => ({ ...prev, showCompleted }))
                    }
                  />
                </View>
                <View className="h-px bg-border ml-4" />
                <View className="flex-row items-center justify-between px-4 py-3">
                  <View className="flex-row items-center gap-3">
                    <AlarmClock size={20} color={secondaryColor} />
                    <Text className="text-body text-text-primary">
                      Overdue first
                    </Text>
                  </View>
                  <Switch
                    value={draft.overdueFirst}
                    onValueChange={(overdueFirst) =>
                      setDraft((prev) => ({ ...prev, overdueFirst }))
                    }
                  />
                </View>
              </View>
            </ScrollView>

            <Pressable
              onPress={() => onApply(draft)}
              className="mt-4 bg-accent h-14 rounded-card items-center justify-center active:opacity-80"
            >
              <Text weight="semibold" className="text-body text-on-accent">
                Show {visibleCount} {visibleCount === 1 ? "task" : "tasks"}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
