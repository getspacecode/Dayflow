import { View } from "react-native";
import Text from "@/components/ui/Text";
import { Project } from "@/api/project";
import SegmentedProgress from "@/components/ui/SegmentedProgress";

type Props = {
  project: Project & { done?: number; total?: number; areaName?: string };
};

export default function ProjectCard({ project }: Props) {
  const tasks = project.tasks ?? [];
  const done = project.done ?? tasks.filter((t) => t.completed).length;
  const total = project.total ?? tasks.length;
  const segments = total > 0 ? total : 12;
  const areaName = project.area?.name ?? project.areaName;

  return (
    <View className="p-4 border border-border bg-surface rounded-card">
      <View className="flex-row justify-between items-center">
        <View className="flex-row gap-3 items-center flex-1">
          <View
            className="w-2 h-6 rounded-xs"
            style={{ backgroundColor: project.color }}
          />
          <Text weight="semibold" className="text-h2 text-text-primary flex-1">
            {project.title}
          </Text>
        </View>
        {areaName ? (
          <Text className="text-text-secondary text-body">{areaName}</Text>
        ) : null}
      </View>
      <View className="mt-3">
        <SegmentedProgress
          value={done}
          total={total}
          color={project.color}
          segments={segments}
        />
        {total > 0 ? (
          <Text className="text-text-secondary text-caption mt-2">
            {done} of {total} done
          </Text>
        ) : (
          <Text className="text-text-secondary text-caption mt-2">
            There are no tasks in this project
          </Text>
        )}
      </View>
    </View>
  );
}
