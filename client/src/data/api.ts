import { ApiError } from "@/api/auth";
import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
  UseMutationOptions,
} from "@tanstack/react-query";
import * as SecureStore from "expo-secure-store";

export const API_URL = "http://192.168.0.100:8000/api";

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await SecureStore.getItemAsync("auth_token");

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) return undefined as T;

  const data = await response.json();

  if (!response.ok) {
    throw new Error((data as ApiError).message ?? "Something went wrong");
  }

  return data as T;
}

interface FetchQueryProps<T> {
  key: string | string[];
  endpoint: string;
  options?: Omit<UseQueryOptions<T, Error>, "queryKey" | "queryFn">;
}

export function useFetch<T>({ key, endpoint, options }: FetchQueryProps<T>) {
  const queryKey = Array.isArray(key) ? key : [key];

  return useQuery<T, Error>({
    queryKey: queryKey,
    queryFn: () => apiFetch<T>(endpoint),
    ...options,
  });
}

interface FetchMutationProps<TData, TVariables> {
  endpoint: string | ((vars: TVariables) => string);
  method?: "POST" | "PUT" | "PATCH" | "DELETE";
  invalidateKeys?: (string | string[])[];
  options?: Omit<UseMutationOptions<TData, Error, TVariables>, "mutationFn">;
}

export function useMutate<TData, TVariables = unknown>({
  endpoint,
  method = "POST",
  invalidateKeys = [],
  options,
}: FetchMutationProps<TData, TVariables>) {
  const queryClient = useQueryClient();

  return useMutation<TData, Error, TVariables>({
    mutationFn: (variables) => {
      const url =
        typeof endpoint === "function" ? endpoint(variables) : endpoint;

      return apiFetch<TData>(url, {
        method,
        body: method === "DELETE" ? undefined : JSON.stringify(variables),
      });
    },
    onSuccess: (data, variables, context) => {
      invalidateKeys.forEach((k) => {
        const keyArray = Array.isArray(k) ? k : [k];
        queryClient.invalidateQueries({ queryKey: keyArray });
      });

      if (options?.onSuccess) {
        (options.onSuccess as Function)(data, variables, context);
      }
    },
    ...options,
  });
}
