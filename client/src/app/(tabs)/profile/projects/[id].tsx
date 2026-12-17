import { Project as ProjectType } from "@/api/project";
import { BackButton } from "@/components";
import Text from "@/components/ui/Text";
import { withOpacity } from "@/data";
import { useLocalSearchParams } from "expo-router";
import { Ellipsis, Pen } from "lucide-react-native";
import { Pressable, useColorScheme, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { gql, useQuery } from "urql";
const ProjectQuery = gql`
  query Project($id: ID!) {
    project(id: $id) {
      title
      color
      area {
        name
      }
      tasks {
        title
        dueAt
        completed
      }
    }
  }
`;
type ProjectQueryData = {
  project: ProjectType;
};
const LittleBar = ({
  completed,
  color,
}: {
  completed: boolean;
  color: string;
}) => {
  return (
    <View
      className={`w-5 h-2 flex-1`}
      style={{
        borderRadius: 2,
        backgroundColor: completed ? color : withOpacity(color, 0.35),
      }}
    />
  );
};
export default function Project() {
  const { id } = useLocalSearchParams();
  const [{ data: { project } = {} as ProjectQueryData, error, fetching }] =
    useQuery<ProjectQueryData>({
      query: ProjectQuery,
      variables: { id },
      requestPolicy: "network-only",
    });
  const theme = useColorScheme();
  const iconColor = theme === "dark" ? "#fff" : "#000";
  if (fetching) return;
  if (error) console.error(error);
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="p-4">
        <BackButton />
        <Pressable className="absolute top-0 right-18 p-2 border border-border bg-surface rounded-full">
          <Pen size={20} color={iconColor} />
        </Pressable>
        <Pressable className="absolute top-0 right-6 p-2 border border-border bg-surface rounded-full">
          <Ellipsis size={20} color={iconColor} />
        </Pressable>
        <View className="mt-12 flex-row items-center gap-4">
          <View
            className="w-4 h-12"
            style={{ backgroundColor: project.color, borderRadius: 4 }}
          />
          <Text weight="semibold" className="text-display">
            {project.title}
          </Text>
        </View>
        <View className="mt-6">
          <View className="flex-row gap-1.5">
            {project.tasks
              ?.sort((a, b) => Number(b.completed) - Number(a.completed))
              .map((task, idx) => (
                <LittleBar
                  completed={task.completed ?? false}
                  color={project.color}
                  key={idx}
                />
              ))}
          </View>
          <View className="flex-row justify-between items-center">
            {project?.tasks?.length ? (
              <Text className="text-text-secondary mt-4">
                {
                  project?.tasks?.filter((task) => task.completed === true)
                    .length
                }{" "}
                of {project?.tasks?.length} done
              </Text>
            ) : (
              <Text className="text-text-secondary mt-4">
                There are no tasks in this project
              </Text>
            )}
            <Text className="text-text-secondary mt-4">
              Area: {project.area?.name}
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
