import { useFetch, useMutate } from "@/data/api";

const key = "areas";

export interface AreaProject {
  id: string;
  title: string;
  color: string;
  areaName?: string;
  done?: number;
  total?: number;
}

export interface AreaTask {
  id: number;
  title: string;
  dueAt: string | null;
  completed: boolean;
}

export interface Area {
  id?: number;
  name: string;
  color: string;
  icon: string;
  projectsCount?: number;
  openItemsCount?: number;
  projects?: AreaProject[];
  tasks?: AreaTask[];
  created_at?: string;
  updated_at?: string;
}

export const useArea = {
  useAll: () => {
    return useFetch<Area[]>({
      endpoint: "/areas",
      key: [key],
      options: {
        staleTime: 0,
        refetchOnMount: "always",
      },
    });
  },
  useOne: (id: string) => {
    return useFetch<Area>({
      endpoint: `/areas/${id}`,
      key: [key, id],
    });
  },
  useStore: () => {
    return useMutate({
      endpoint: `/areas`,
      method: "POST",
      invalidateKeys: [key],
    });
  },
  useDestroy: (id: string) => {
    return useMutate({
      endpoint: `/areas/${id}`,
      method: "DELETE",
      invalidateKeys: [key, id],
    });
  },
  useUpdate: (id: string) => {
    return useMutate({
      endpoint: `/areas/${id}`,
      method: "PATCH",
      invalidateKeys: [key, id],
    });
  },
  useCount: () => {
    return useFetch<{ count: number }>({
      endpoint: "/areas/count",
      key: [key, "count"],
    });
  },
};
