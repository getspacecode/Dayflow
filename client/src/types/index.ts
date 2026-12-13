// Shared TypeScript types for the Dayflow client
// Central location to avoid type duplication across api/, components/, and screens/

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
}

export interface ApiError {
  message?: string;
  errors?: Record<string, string[]>;
}

export interface ColorScheme {
  light: Record<string, string>;
  dark: Record<string, string>;
}

export type ThemeMode = "light" | "dark" | "system";

export type AccentName = string;

export interface ScreenRoute {
  name: string;
  title: string;
  icon: string;
}

export interface UserSettings {
  theme: ThemeMode;
  accent: AccentName;
  notifications: boolean;
  timezone: string;
}
