import { useMutate } from "@/data/api";

const key = "tasks";

export interface Task {
  id?: number;
  title: string;
  note?: string | null;
  dueAt?: string | null;
  priority?: number;
  projectId?: string | null;
  areaId?: number;
  reminder?: number | null;
  repeat?: string | null;
  completed?: boolean;
  tags?: number[];
  createdAt?: string;
  updatedAt?: string;
}

export type CreateTaskInput = {
  title: string;
  note?: string | null;
  dueAt: string;
  priority: number;
  projectId: string | null;
  areaId?: number | null;
  reminder?: number | null;
  repeat?: string | null;
  tags?: string[];
};

export const useTasks = {
  useStore: () => {
    return useMutate<Task, CreateTaskInput>({
      endpoint: "/tasks",
      method: "POST",
      invalidateKeys: [key],
    });
  },
};
