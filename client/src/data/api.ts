import { ApiError } from "@/types/auth";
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

  const data = await response.json();

  if (!response.ok) {
    throw new Error((data as ApiError).message ?? "Something went wrong");
  }

  return data as T;
}

export const keys = {
  auth: ["auth"],
};
