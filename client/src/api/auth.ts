import { apiFetch } from "@/data/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as SecureStore from "expo-secure-store";
export interface AuthUser {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  profile_photo_path: string | null;
}
export interface AuthResponse {
  message: string;
  user: AuthUser;
  token: string;
}

export interface ApiError {
  message?: string;
  errors?: Record<string, string[]>;
}
const key = "auth";
const nakedAuthFns = {
  login: async (email: string, password: string): Promise<AuthUser> => {
    const data = await apiFetch<AuthResponse>("/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    await SecureStore.setItemAsync("auth_token", data.token);

    return data.user;
  },

  register: async (
    name: string,
    email: string,
    password: string,
    password_confirmation: string,
  ): Promise<AuthUser> => {
    const data = await apiFetch<AuthResponse>("/register", {
      method: "POST",
      body: JSON.stringify({
        name,
        email,
        password,
        password_confirmation,
      }),
    });

    await SecureStore.setItemAsync("auth_token", data.token);

    return data.user;
  },

  me: async (): Promise<AuthUser> => {
    const data = await apiFetch<{ user: AuthUser }>("/me");
    return data.user;
  },

  logout: async (): Promise<void> => {
    await apiFetch("/logout", {
      method: "POST",
    });

    await SecureStore.deleteItemAsync("auth_token");
  },
  forgotPassword: async (email: string): Promise<void> => {
    await apiFetch("/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  resetPassword: async (
    email: string,
    token: string,
    password: string,
    password_confirmation: string,
  ): Promise<void> => {
    await apiFetch("/reset-password", {
      method: "POST",
      body: JSON.stringify({
        email,
        token,
        password,
        password_confirmation,
      }),
    });
  },

  resendVerification: async (): Promise<void> => {
    await apiFetch("/email/resend", {
      method: "POST",
    });
  },
};

export const auth = {
  useLogin: () =>
    useMutation({
      mutationKey: [key, "login"],
      mutationFn: ({ email, password }: { email: string; password: string }) =>
        nakedAuthFns.login(email, password),
    }),

  useRegister: () =>
    useMutation({
      mutationKey: ["auth", "register"],
      mutationFn: ({
        name,
        email,
        password,
        password_confirmation,
      }: {
        name: string;
        email: string;
        password: string;
        password_confirmation: string;
      }) => nakedAuthFns.register(name, email, password, password_confirmation),
    }),

  useMe: () =>
    useQuery({
      queryKey: [key, "me"],
      queryFn: nakedAuthFns.me,
    }),

  useLogout: () =>
    useMutation({
      mutationKey: [key, "logout"],
      mutationFn: nakedAuthFns.logout,
    }),
  useForgotPassword: () =>
    useMutation({
      mutationKey: [key, "forgot-password"],
      mutationFn: ({ email }: { email: string }) =>
        nakedAuthFns.forgotPassword(email),
    }),

  useResetPassword: () =>
    useMutation({
      mutationKey: [key, "reset-password"],
      mutationFn: ({
        email,
        token,
        password,
        password_confirmation,
      }: {
        email: string;
        token: string;
        password: string;
        password_confirmation: string;
      }) =>
        nakedAuthFns.resetPassword(
          email,
          token,
          password,
          password_confirmation,
        ),
    }),

  useResendVerification: () =>
    useMutation({
      mutationKey: [key, "resend-verification"],
      mutationFn: nakedAuthFns.resendVerification,
    }),
};
export const getMe = nakedAuthFns.me;
export const logoutUser = nakedAuthFns.logout;
