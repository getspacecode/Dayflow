import React, { createContext, useContext, useEffect, useState } from "react";
import {
  AuthUser,
  MeData,
  MeDocument,
  DeleteAccountDocument,
  LogoutDocument,
  clearSession,
  getToken,
} from "@/api/auth";
import { client } from "@/data/graphql";
import { getGuestProfile } from "@/local/db";
import { setLocalMode } from "@/local/mode";

interface AuthContextType {
  user: AuthUser | null;
  isGuest: boolean;
  isLoading: boolean;
  logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const GUEST_ID = "local-guest";

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    const token = await getToken();

    if (!token) {
      setLocalMode(true);
      setUser(getGuestProfile());
      return;
    }

    setLocalMode(false);
    let lastError: unknown;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const result = await client
          .query<MeData>(MeDocument, {}, { requestPolicy: "network-only" })
          .toPromise();

        if (result.error) {
          throw result.error;
        }

        setUser(result.data?.me ?? null);
        return;
      } catch (error) {
        // Token is invalid/expired — drop the stale session.
        if (error instanceof Error && error.message.includes("Unauthenticated")) {
          await clearSession();
          setLocalMode(true);
          setUser(getGuestProfile());
          return;
        }

        // Transient failure (server not up yet, network not ready at cold
        // start) — keep the session and retry before giving up.
        lastError = error;

        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
        }
      }
    }

    throw lastError;
  };

  const logout = async () => {
    await client
      .mutation(LogoutDocument, {})
      .toPromise()
      .catch(() => null);
    await clearSession();
    setUser(getGuestProfile());
  };

  const deleteAccount = async (password: string) => {
    const result = await client
      .mutation(DeleteAccountDocument, { password })
      .toPromise();

    if (result.error || !result.data?.deleteAccount) {
      throw new Error(result.error?.message ?? "Could not delete account.");
    }

    await clearSession();
    setUser(getGuestProfile());
  };

  useEffect(() => {
    const initializeAuth = async () => {
      await refreshUser().catch(() => undefined);
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest: user?.id === GUEST_ID,
        isLoading,
        logout,
        deleteAccount,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
