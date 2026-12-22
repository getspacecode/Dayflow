export const PROJECT_COLORS = {
  indigo: "#6366F1",
  pink: "#EC4899",
  green: "#10B981",
  amber: "#F59E0B",
  red: "#EF4444",
  cyan: "#06B6D4",
  violet: "#8B5CF6",
  lime: "#84CC16",
};

export const PROJECT_PALETTE = Object.values(PROJECT_COLORS);

export const ACCENTS = {
  indigo: { light: "#6366F1", dark: "#818CF8" },
  pink: { light: "#EC4899", dark: "#F472B6" },
  green: { light: "#10B981", dark: "#34D399" },
  amber: { light: "#F59E0B", dark: "#FBBF24" },
  cyan: { light: "#06B6D4", dark: "#22D3EE" },
  violet: { light: "#8B5CF6", dark: "#A78BFA" },
};

export const palette = {
  light: {
    bg: "#FAFAFA",
    surface: "#FFFFFF",
    border: "#E5E7EB",
    textPrimary: "#111827",
    textSecondary: "#6B7280",
    accent: "#6366F1",
    success: "#10B981",
    warning: "#F59E0B",
    danger: "#EF4444",
    p0: "#EF4444",
    p1: "#F59E0B",
    p2: "#3B82F6",
    p3: "#9CA3AF",
    task: "#6366F1",
    event: "#10B981",
    reminder: "#F59E0B",
    habit: "#EC4899",
    note: "#06B6D4",
    goal: "#8B5CF6",
    proj1: "#6366F1",
    proj2: "#EC4899",
    proj3: "#10B981",
    proj4: "#F59E0B",
    proj5: "#EF4444",
    proj6: "#06B6D4",
    proj7: "#8B5CF6",
    proj8: "#84CC16",
  },
  dark: {
    bg: "#0F0F12",
    surface: "#1A1A1F",
    border: "#2A2A33",
    textPrimary: "#F9FAFB",
    textSecondary: "#9CA3AF",
    accent: "#818CF8",
    success: "#34D399",
    warning: "#FBBF24",
    danger: "#F87171",
    p0: "#EF4444",
    p1: "#F59E0B",
    p2: "#3B82F6",
    p3: "#9CA3AF",
    task: "#6366F1",
    event: "#10B981",
    reminder: "#F59E0B",
    habit: "#EC4899",
    note: "#06B6D4",
    goal: "#8B5CF6",
    proj1: "#6366F1",
    proj2: "#EC4899",
    proj3: "#10B981",
    proj4: "#F59E0B",
    proj5: "#EF4444",
    proj6: "#06B6D4",
    proj7: "#8B5CF6",
    proj8: "#84CC16",
  },
};

function hexToRgb(hex: string): string {
  const bigint = parseInt(hex.replace("#", ""), 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `${r} ${g} ${b}`;
}

export const cssVariables = {
  light: {
    "--color-bg": hexToRgb(palette.light.bg),
    "--color-surface": hexToRgb(palette.light.surface),
    "--color-border": hexToRgb(palette.light.border),
    "--color-text-primary": hexToRgb(palette.light.textPrimary),
    "--color-text-secondary": hexToRgb(palette.light.textSecondary),
    "--color-accent": hexToRgb(palette.light.accent),
    "--color-success": hexToRgb(palette.light.success),
    "--color-warning": hexToRgb(palette.light.warning),
    "--color-danger": hexToRgb(palette.light.danger),
  },
  dark: {
    "--color-bg": hexToRgb(palette.dark.bg),
    "--color-surface": hexToRgb(palette.dark.surface),
    "--color-border": hexToRgb(palette.dark.border),
    "--color-text-primary": hexToRgb(palette.dark.textPrimary),
    "--color-text-secondary": hexToRgb(palette.dark.textSecondary),
    "--color-accent": hexToRgb(palette.dark.accent),
    "--color-success": hexToRgb(palette.dark.success),
    "--color-warning": hexToRgb(palette.dark.warning),
    "--color-danger": hexToRgb(palette.dark.danger),
  },
};

export function getColor(colorName: string, isDark: boolean): string {
  if (isDark && colorName in palette.dark) {
    return (palette.dark as Record<string, string>)[colorName];
  }
  return (palette.light as Record<string, string>)[colorName] || "#000000";
}

export function withOpacity(hex: string, opacity: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export { hexToRgb };

export type AccentName = keyof typeof ACCENTS;

