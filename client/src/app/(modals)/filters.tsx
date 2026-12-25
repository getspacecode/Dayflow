import { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { gql, useQuery } from "urql";
import { router } from "expo-router";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { Chip } from "@/components/ui/Chips";
import DateTimePicker from "@/components/selectors/DateTimePicker";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import { Project } from "@/api/project";
import { Tag } from "@/api/tag";
import {
  createDefaultGlobalFilters,
  SEARCH_TYPES,
  useGlobalFilterStore,
  type GlobalFilters,
  type SearchType,
  type StatusFilter,
} from "@/store/filters";

const OptionsQuery = gql`
  query FilterOptions {
    projects {
      id
      title
      color
    }
    tags {
      id
      name
    }
  }
`;

const PRIORITIES = [0, 1, 2, 3];
const STATUSES: { id: StatusFilter; label: string }[] = [
  { id: "open", label: "Open" },
  { id: "completed", label: "Completed" },
];

function toDateKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDateKey(value: string | null): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function toggleItem<T>(items: T[], value: T): T[] {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value];
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text
      weight="semibold"
      className="text-caption text-text-secondary mt-5 mb-2"
    >
      {children}
    </Text>
  );
}

export default function FiltersScreen() {
  const { isDark } = useTheme();
  const storeFilters = useGlobalFilterStore((state) => state.filters);
  const setFilters = useGlobalFilterStore((state) => state.setFilters);
  const [draft, setDraft] = useState<GlobalFilters>(() => ({
    ...storeFilters,
    types: [...storeFilters.types],
    statuses: [...storeFilters.statuses],
    priorities: [...storeFilters.priorities],
    projectIds: [...storeFilters.projectIds],
    tagIds: [...storeFilters.tagIds],
  }));
  const [{ data, error }, reexecute] = useQuery<{
    projects: Project[];
    tags: Tag[];
  }>({
    query: OptionsQuery,
    requestPolicy: "network-only",
  });
  const projects = useMemo(() => data?.projects ?? [], [data?.projects]);
  const tags = useMemo(() => data?.tags ?? [], [data?.tags]);

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Filters" onBack={() => router.back()} />
          <ErrorState
            message="We couldn't load filter options."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        </View>
      </SafeAreaView>
    );
  }

  const toggleType = (type: SearchType) => {
    setDraft((prev) => ({
      ...prev,
      types: toggleItem(prev.types, type),
    }));
  };

  const reset = () => {
    setDraft(createDefaultGlobalFilters());
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header title="Filters" onBack={() => router.back()} />

        <ScrollView
          className="flex-1 mt-4"
          contentContainerStyle={{ paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          <SectionLabel>Content types</SectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {SEARCH_TYPES.map((type) => (
              <Chip
                key={type.id}
                label={type.label}
                selected={draft.types.includes(type.id)}
                onPress={() => toggleType(type.id)}
              />
            ))}
          </View>

          <SectionLabel>Status</SectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {STATUSES.map((status) => (
              <Chip
                key={status.id}
                label={status.label}
                selected={draft.statuses.includes(status.id)}
                onPress={() =>
                  setDraft((prev) => ({
                    ...prev,
                    statuses: toggleItem(prev.statuses, status.id),
                  }))
                }
              />
            ))}
          </View>

          <SectionLabel>Priority</SectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {PRIORITIES.map((priority) => (
              <Chip
                key={priority}
                label={`P${priority}`}
                colorDot={getColor(`p${priority}`, isDark)}
                selected={draft.priorities.includes(priority)}
                onPress={() =>
                  setDraft((prev) => ({
                    ...prev,
                    priorities: toggleItem(prev.priorities, priority),
                  }))
                }
              />
            ))}
          </View>

          {projects.length > 0 ? (
            <>
              <SectionLabel>Projects</SectionLabel>
              <View className="flex-row flex-wrap gap-2">
                {projects.map((project) => (
                  <Chip
                    key={project.id}
                    label={project.title}
                    colorDot={project.color}
                    selected={draft.projectIds.includes(project.id ?? "")}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        projectIds: toggleItem(
                          prev.projectIds,
                          project.id ?? "",
                        ),
                      }))
                    }
                  />
                ))}
              </View>
            </>
          ) : null}

          {tags.length > 0 ? (
            <>
              <SectionLabel>Tags</SectionLabel>
              <View className="flex-row flex-wrap gap-2">
                {tags.map((tag) => (
                  <Chip
                    key={tag.id}
                    label={`#${tag.name}`}
                    selected={draft.tagIds.includes(tag.id ?? "")}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        tagIds: toggleItem(prev.tagIds, tag.id ?? ""),
                      }))
                    }
                  />
                ))}
              </View>
            </>
          ) : null}

          <SectionLabel>Date range</SectionLabel>
          <View className="bg-surface border border-border rounded-card p-3 gap-2">
            <DateTimePicker
              date={parseDateKey(draft.dateFrom)}
              onDateChange={(date) =>
                setDraft((prev) => ({
                  ...prev,
                  dateFrom: date ? toDateKey(date) : null,
                }))
              }
              label="From"
              noDateLabel="Any date"
              dateOnly
            />
            <View className="h-px bg-border" />
            <DateTimePicker
              date={parseDateKey(draft.dateTo)}
              onDateChange={(date) =>
                setDraft((prev) => ({
                  ...prev,
                  dateTo: date ? toDateKey(date) : null,
                }))
              }
              label="To"
              noDateLabel="Any date"
              dateOnly
            />
          </View>
        </ScrollView>

        <View className="flex-row gap-3 pt-3">
          <Pressable
            onPress={reset}
            className="h-14 px-5 rounded-card border border-border bg-surface items-center justify-center active:opacity-60"
          >
            <Text weight="semibold" className="text-body text-text-primary">
              Reset
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setFilters(draft);
              router.back();
            }}
            className="flex-1 h-14 rounded-card bg-accent items-center justify-center active:opacity-80"
          >
            <Text weight="semibold" className="text-body text-on-accent">
              Apply filters
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
