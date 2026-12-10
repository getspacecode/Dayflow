import { useFetch, useMutate } from "@/data/api";
export type Tag = {
  id?: number;
  name: string;
  createdAt?: string;
  updatedAt?: string;
};
const key = "tags";
export const useTags = {
  useAll: () => {
    return useFetch<Tag[]>({
      endpoint: "/tags",
      key,
    });
  },
  useStore: () => {
    return useMutate({
      endpoint: "/tags",
      invalidateKeys: [key],
    });
  },
};
