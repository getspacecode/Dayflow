import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  useColorScheme,
  View,
} from "react-native";
import Text from "./Text";
import { Project } from "@/api/project";
import { ChevronRight, Folder } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { gql, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";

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
const ChooseProjectModal = ({
  data,
  visible,
  onClose,
  setProject,
  selectedProject,
}: {
  selectedProject: string | null;
  data: Project[];
  visible: boolean;
  onClose: () => void;
  setProject: (p: Project | null) => void;
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        className="flex-1 items-center justify-center bg-black/50 p-5"
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          className="w-full max-w-md"
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            className="rounded-xl bg-surface p-6 gap-4"
          >
            <Text>Choose project</Text>

            <View className="gap-2">
              {data.map((p) => (
                <Pressable
                  disabled={selectedProject === p.id}
                  key={p.id}
                  onPress={() => {
                    setProject(p);
                    onClose();
                  }}
                  className={`border ${selectedProject === p.id ? "border-accent" : "border-border"} rounded-md bg-surface  p-3 flex-row gap-2`}
                >
                  <View
                    className="w-4 h-4"
                    style={{ backgroundColor: p.color, borderRadius: 4 }}
                  />
                  <Text>{p.title}</Text>
                </Pressable>
              ))}
              <Pressable
                disabled={selectedProject === null}
                onPress={() => {
                  setProject(null);
                  onClose();
                }}
                className={`border ${selectedProject === null ? "border-accent" : "border-border"} rounded-md bg-surface  p-3 flex-row gap-2`}
              >
                <View
                  className="w-4 h-4"
                  style={{ backgroundColor: "#fff", borderRadius: 4 }}
                />
                <Text>None</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
export default function ProjectSelector({
  onSelect,
}: {
  onSelect: (p: string | null) => void;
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
  const theme = useColorScheme();
  const iconColor = theme === "dark" ? "#9ca3af" : "#6b7280";
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const initialized = useRef(false);
  useEffect(() => {
    if (!initialized.current && projects?.length) {
      initialized.current = true;
      setSelectedProject(projects[0]);
      if (projects[0]?.id !== undefined) {
        onSelect(projects[0].id);
      }
    }
  }, [projects, onSelect]);

  if (fetching && !projects) return <ActivityIndicator />;
  if (error) {
    console.error(error);
    return null;
  }
  if (!projects) return null;
  return (
    <View className="flex-row items-center justify-between">
      <View className="flex-row gap-2 items-center">
        <Folder size={20} color={iconColor} />
        <Text>Project</Text>
      </View>
      <View className="flex-row items-center gap-4">
        <Pressable
          onPress={() => setPopup(true)}
          className="flex-row items-center gap-2"
        >
          <View
            className="w-4 h-4"
            style={{
              backgroundColor: selectedProject?.color ?? "#FFFFFF",
              borderRadius: 4,
            }}
          />
          <Text weight="semibold" className="text-text-secondary text-caption">
            {selectedProject?.title ?? "None"}
          </Text>
        </Pressable>
        <ChevronRight size={20} color={iconColor} />
      </View>
      <ChooseProjectModal
        selectedProject={selectedProject?.id ?? null}
        setProject={(p) => {
          setSelectedProject(p);
          if (p !== null) {
            onSelect(p.id ?? "");
          } else {
            onSelect(null);
          }
        }}
        visible={popup}
        data={projects}
        onClose={() => setPopup(false)}
      />
    </View>
  );
}
