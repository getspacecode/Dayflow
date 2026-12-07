import { useFetch, useMutate } from "@/data/api";

const key = "areas";

export interface Area {
  id?: number;
  name: string;
  color: string;
  icon: string;
  created_at?: string;
  updated_at?: string;
}

export const useArea = {
  all: () => {
    return useFetch<Area[]>({
      endpoint: "/areas",
      key: [key],
      options: {
        staleTime: 0,
        refetchOnMount: "always",
      },
    });
  },
  one: (id: string) => {
    return useFetch<Area>({
      endpoint: `/areas/${id}`,
      key: [key, id],
    });
  },
  store: () => {
    return useMutate({
      endpoint: `/areas`,
      method: "POST",
      invalidateKeys: [key],
    });
  },
  destroy: (id: string) => {
    return useMutate({
      endpoint: `/areas/${id}`,
      method: "DELETE",
      invalidateKeys: [key, id],
    });
  },
  update: (id: string) => {
    return useMutate({
      endpoint: `/areas/${id}`,
      method: "PATCH",
      invalidateKeys: [key, id],
    });
  },
  count: () => {
    return useFetch<{ count: number }>({
      endpoint: "/areas/count",
      key: [key, "count"],
    });
  },
};
