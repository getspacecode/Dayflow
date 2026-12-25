import {
  ActivityIndicator,
  Modal,
  Pressable,
  View,
} from "react-native";
import Text from "@/components/ui/Text";
import { Project } from "@/api/project";
import { Check, ChevronRight, Folder, Plus } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { gql, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import { router } from "expo-router";

const ProjectsOptionsQuery = gql`
  query ProjectOptions {
    projects {
      id
      title
      color
    }
  }
`;

type ProjectOptionsData = { projects: Project[] };

export default function ProjectSelector({
  onSelect,
  defaultValue,
  autoSelectFirst = true,
  label = "Project",
  noneLabel = "No project",
}: {
  onSelect: (p: string | null) => void;
  defaultValue?: string | null;
  autoSelectFirst?: boolean;
  label?: string;
  noneLabel?: string;
}) {
  const [{ data, error, fetching }, reexecute] = useQuery<
    ProjectOptionsData
  >({
    query: ProjectsOptionsQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);
  const projects = data?.projects;
  const [popup, setPopup] = useState(false);
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const accent = getColor("accent", isDark);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current || !projects) return;
    initialized.current = true;

    const initialProject =
      (defaultValue
        ? projects.find((project) => project.id === defaultValue)
        : null) ??
      (autoSelectFirst ? projects[0] : null) ??
      null;

    setSelectedProject(initialProject);
    onSelect(initialProject?.id ?? null);
  }, [projects, onSelect, defaultValue, autoSelectFirst]);

  if (fetching && !projects) return <ActivityIndicator />;
  if (error && !projects) {
    return (
      <Pressable
        onPress={() => reexecute({ requestPolicy: "network-only" })}
        className="flex-row items-center justify-between active:opacity-60"
      >
        <View className="flex-row gap-3 items-center">
          <Folder size={20} color={secondary} />
          <Text className="text-danger text-caption">
            Could not load projects. Tap to retry.
          </Text>
        </View>
      </Pressable>
    );
  }
  if (!projects) return null;

  const select = (p: Project | null) => {
    setSelectedProject(p);
    onSelect(p?.id ?? null);
    setPopup(false);
  };

  return (
    <View className="flex-row items-center justify-between">
      <View className="flex-row gap-3 items-center">
        <Folder size={20} color={secondary} />
        <Text className="text-text-primary text-body">{label}</Text>
      </View>
      <Pressable
        onPress={() => setPopup(true)}
        className="flex-row items-center gap-2 active:opacity-60"
      >
        <View className="flex-row items-center gap-2">
          <View
            className="w-3 h-3 rounded-indicator"
            style={{
              backgroundColor: selectedProject?.color ?? getColor("border", isDark),
            }}
          />
          <Text className="text-text-secondary text-caption">
            {selectedProject?.title ?? noneLabel}
          </Text>
        </View>
        <ChevronRight size={20} color={secondary} />
      </Pressable>

      <Modal
        visible={popup}
        transparent
        animationType="fade"
        onRequestClose={() => setPopup(false)}
      >
        <Pressable
          onPress={() => setPopup(false)}
          className="flex-1 bg-overlay justify-end"
        >
          <Pressable onPress={(e) => e.stopPropagation()} className="w-full">
            <View className="bg-surface w-full rounded-t-sheet px-4 pt-3 pb-8">
              <View className="items-center mb-4">
                <View className="h-1 w-10 bg-border rounded-pill" />
              </View>
              <Text weight="semibold" className="text-h2 mb-2">
                {label}
              </Text>

              <View>
                <Pressable
                  onPress={() => select(null)}
                  className="flex-row items-center justify-between py-4 active:opacity-60"
                >
                  <View className="flex-row items-center gap-3">
                    <View className="w-3 h-3 rounded-indicator bg-border" />
                    <Text className="text-body text-text-primary">
                      {noneLabel}
                    </Text>
                  </View>
                  {selectedProject === null && (
                    <Check size={18} color={accent} />
                  )}
                </Pressable>
                <View className="h-px bg-border" />

                {projects.map((p, idx) => (
                  <View key={p.id}>
                    <Pressable
                      onPress={() => select(p)}
                      className="flex-row items-center justify-between py-4 active:opacity-60"
                    >
                      <View className="flex-row items-center gap-3">
                        <View
                          className="w-3 h-3 rounded-indicator"
                          style={{ backgroundColor: p.color }}
                        />
                        <Text className="text-body text-text-primary">
                          {p.title}
                        </Text>
                      </View>
                      {selectedProject?.id === p.id && (
                        <Check size={18} color={accent} />
                      )}
                    </Pressable>
                    {idx !== projects.length - 1 && (
                      <View className="h-px bg-border" />
                    )}
                  </View>
                ))}
                <View className="h-px bg-border" />
              </View>

              <Pressable
                onPress={() => {
                  setPopup(false);
                  router.push("/(modals)/add-project" as any);
                }}
                className="flex-row items-center gap-3 py-4 active:opacity-60"
              >
                <Plus size={18} color={accent} />
                <Text weight="semibold" className="text-body text-accent">
                  New project
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
