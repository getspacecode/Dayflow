import React, { createContext, useContext, useState } from "react";
import { AuthUser } from "@/api/auth";
import { getGuestProfile } from "@/local/db";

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
  const [user, setUser] = useState<AuthUser | null>(() => getGuestProfile());

  const refreshUser = async () => {
    setUser(getGuestProfile());
  };

  const logout = async () => {
    setUser(getGuestProfile());
  };

  const deleteAccount = async () => {
    throw new Error("Cloud accounts are managed from Version control.");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest: true,
        isLoading: false,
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
