import React, { createContext, useContext, useEffect, useState } from "react";
import {
  AuthUser,
  MeData,
  MeDocument,
  LogoutDocument,
  clearSession,
  getToken,
} from "@/api/auth";
import { client } from "@/data/graphql";

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    const token = await getToken();

    if (!token) {
      setUser(null);
      return;
    }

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
          setUser(null);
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

    console.error("Refresh user failed:", lastError);
    throw lastError;
  };

  const logout = async () => {
    try {
      await client.mutation(LogoutDocument, {}).toPromise();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      await clearSession();
      setUser(null);
    }
  };

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        await refreshUser();
      } catch (error) {
        console.error("Auth initialization failed:", error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, logout, refreshUser }}>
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
