import { View } from "react-native";
import Text from "./Text";
import { Project } from "@/api/project";
import { projectIcons, withOpacity } from "@/data";
type Props = {
  project: Project;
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
export default function ProjectComponent({ project }: Props) {
  return (
    <View className="p-4 border border-border bg-surface rounded-2xl">
      <View className="flex-row justify-between">
        <View className="flex-row gap-3 items-center">
          <View
            className="w-2 h-6 rounded-md"
            style={{ backgroundColor: project.color }}
          />
          <Text weight="semibold" className="text-h2">
            {project.title}
          </Text>
        </View>
        <Text className="text-text-secondary text-body">
          {project.area?.name}
        </Text>
      </View>
      <View className="mt-4">
        <View className="flex-row gap-1.5">
          {project?.tasks
            ?.sort((a, b) => Number(b.completed) - Number(a.completed))
            .map((task, idx) => (
              <LittleBar
                completed={task.completed ?? false}
                color={project.color}
                key={idx}
              />
            ))}
        </View>
        {project?.tasks?.length ? (
          <Text className="text-text-secondary mt-4">
            {project?.tasks?.filter((task) => task.completed === true).length}{" "}
            of {project?.tasks?.length} done
          </Text>
        ) : (
          <Text className="text-text-secondary mt-4">
            There are no tasks in this project
          </Text>
        )}
      </View>
    </View>
  );
}
