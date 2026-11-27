// Updated theme.ts
import { vars } from "nativewind";

export const lightTheme = vars({
  "--color-bg": "250 250 250", // #FAFAFA
  "--color-surface": "255 255 255", // #FFFFFF
  "--color-border": "229 231 235", // #E5E7EB
  "--color-text-primary": "17 24 39", // #111827
  "--color-text-secondary": "107 114 128", // #6B7280

  "--color-accent": "99 102 241", // #6366F1
  "--color-success": "16 185 129", // #10B981
  "--color-warning": "245 158 11", // #F59E0B
  "--color-danger": "239 68 68", // #EF4444
});

export const darkTheme = vars({
  "--color-bg": "15 15 18", // #0F0F12
  "--color-surface": "26 26 31", // #1A1A1F
  "--color-border": "42 42 51", // #2A2A33
  "--color-text-primary": "249 250 251", // #F9FAFB
  "--color-text-secondary": "156 163 175", // #9CA3AF

  "--color-accent": "129 140 248", // #818CF8
  "--color-success": "52 211 153", // #34D399
  "--color-warning": "251 191 36", // #FBBF24
  "--color-danger": "248 113 113", // #F87171
});
