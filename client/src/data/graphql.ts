import { Client, cacheExchange, fetchExchange, type Exchange } from "urql";
import { pipe, tap } from "wonka";
import * as SecureStore from "expo-secure-store";
import { getAuthTokenOverride } from "@/api/auth";
import { API_URL } from "@/data/api";
import { requestNotificationRefresh } from "@/data/notificationEvents";
import { localExchange } from "@/local/exchange";

export const GRAPHQL_URL = `${API_URL.replace(/\/api\/?$/, "")}/graphql`;

const notificationRefreshExchange: Exchange =
  ({ forward }) =>
  (ops$) =>
    pipe(
      forward(ops$),
      tap((result) => {
        if (result.operation.kind === "mutation" && !result.error) {
          requestNotificationRefresh();
        }
      }),
    );

export const client = new Client({
  url: GRAPHQL_URL,
  exchanges: [
    notificationRefreshExchange,
    localExchange,
    cacheExchange,
    fetchExchange,
  ],
  fetch: async (input, init) => {
    const token =
      getAuthTokenOverride() ?? (await SecureStore.getItemAsync("auth_token"));

    return fetch(input, {
      ...init,
      headers: {
        ...(init?.headers as Record<string, string> | undefined),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  },
});
