import { Client, cacheExchange, fetchExchange, type Operation } from "urql";
import { authExchange } from "@urql/exchange-auth";
import * as SecureStore from "expo-secure-store";

export const client = new Client({
  url: "http://192.168.0.100:8000/graphql",
  exchanges: [
    cacheExchange,
    authExchange(async (utils) => {
      const token = await SecureStore.getItemAsync("auth_token");

      return {
        addAuthToOperation: (operation: Operation) => {
          if (!token) return operation;

          return utils.appendHeaders(operation, {
            Authorization: `Bearer ${token}`,
          });
        },
        willAuthError: () => {
          return !token;
        },
        didAuthError: (error) => {
          return error.graphQLErrors.some(
            (e) => e.extensions?.category === "authentication",
          );
        },
        refreshAuth: async () => {
          await SecureStore.deleteItemAsync("auth_token");
        },
      };
    }),
    fetchExchange,
  ],
});
