import { Client, cacheExchange, fetchExchange } from "urql";
import * as SecureStore from "expo-secure-store";
import { API_URL } from "@/data/api";
import { localExchange } from "@/local/exchange";

export const GRAPHQL_URL = `${API_URL.replace(/\/api\/?$/, "")}/graphql`;

export const client = new Client({
  url: GRAPHQL_URL,
  exchanges: [localExchange, cacheExchange, fetchExchange],
  fetch: async (input, init) => {
    const token = await SecureStore.getItemAsync("auth_token");

    return fetch(input, {
      ...init,
      headers: {
        ...(init?.headers as Record<string, string> | undefined),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  },
});
