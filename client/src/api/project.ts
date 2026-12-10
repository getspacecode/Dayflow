import { useFetch, useMutate } from "@/data/api";
import { IconData } from "@/data/icons";

type ProjectStatuses = "active" | "completed" | "paused";
export interface Project {
  id?: string;
  title: string;
  desc?: string;
  color: string;
  icon: IconData;
  status: ProjectStatuses;
  startAt?: Date;
  dueAt?: Date;
  completedAt?: Date;
  areaId?: number;
  createdAt?: Date;
  updatedAt?: Date;
}
const key = "projects";

export const useProjects = {
  useStore: () => {
    return useMutate({
      endpoint: "/projects",
      method: "POST",
      invalidateKeys: [key],
    });
  },
  useAll: () => {
    return useFetch<Project[]>({
      endpoint: "/projects",
      key,
    });
  },
};
