// tailwind.config.js
const { palette } = require("./src/data/colors");

// NativeWind uses a 14px rem by default, which throws spacing/radius off the
// design system's 4pt grid. Define explicit pixel values instead.
const spacing = { 0: "0px" };
for (let i = 1; i <= 150; i++) spacing[i] = `${i * 4}px`;
spacing[0.5] = "2px";
spacing[1.5] = "6px";
spacing[2.5] = "10px";
spacing[3.5] = "14px";

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Theme dependent colors (CSS variables)
        bg: "rgb(var(--color-bg) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        border: "rgb(var(--color-border) / <alpha-value>)",
        "text-primary": "rgb(var(--color-text-primary) / <alpha-value>)",
        "text-secondary": "rgb(var(--color-text-secondary) / <alpha-value>)",
        "text2": "rgb(var(--color-text-secondary) / <alpha-value>)",
        accent: "rgb(var(--color-accent) / <alpha-value>)",
        success: "rgb(var(--color-success) / <alpha-value>)",
        warning: "rgb(var(--color-warning) / <alpha-value>)",
        danger: "rgb(var(--color-danger) / <alpha-value>)",
        overlay: "rgba(0, 0, 0, 0.4)",
        "overlay-soft": "rgba(0, 0, 0, 0.2)",
        "on-accent": "#FFFFFF",
        "on-bright": "#111827",

        // Static colors pulled from colors.ts
        p0: palette.light.p0,
        p1: palette.light.p1,
        p2: palette.light.p2,
        p3: palette.light.p3,

        task: palette.light.task,
        event: palette.light.event,
        reminder: palette.light.reminder,
        habit: palette.light.habit,
        note: palette.light.note,
        goal: palette.light.goal,

        indigo: palette.light.proj1,
        pink: palette.light.proj2,
        green: palette.light.proj3,
        amber: palette.light.proj4,
        red: palette.light.proj5,
        cyan: palette.light.proj6,
        violet: palette.light.proj7,
        lime: palette.light.proj8,

        "proj-1": palette.light.proj1,
        "proj-2": palette.light.proj2,
        "proj-3": palette.light.proj3,
        "proj-4": palette.light.proj4,
        "proj-5": palette.light.proj5,
        "proj-6": palette.light.proj6,
        "proj-7": palette.light.proj7,
        "proj-8": palette.light.proj8,

        illustration: {
          line: palette.light.border,
          purple: palette.light.accent,
          green: palette.light.success,
          pink: palette.light.habit,
          lightGreen: palette.light.success,
          orange: palette.light.warning,
          blue: palette.light.note,
        },
      },
      fontFamily: {
        sans: ["Inter", "System"],
      },
      // Typography: Inter, line height 1.4 (see foundations images)
      // Font weight is applied through the Text `weight` prop (Inter font
      // files), so these tokens intentionally do NOT set fontWeight.
      fontSize: {
        display: ["32px", { lineHeight: "1.4" }],
        h1: ["24px", { lineHeight: "1.4" }],
        h2: ["20px", { lineHeight: "1.4" }],
        body: ["16px", { lineHeight: "1.4" }],
        caption: ["13px", { lineHeight: "1.4" }],
        micro: ["11px", { lineHeight: "1.4" }],
      },
      spacing,
      // Design radii: chip, card/button, sheet, sheet top, pill
      borderRadius: {
        chip: "8px",
        card: "12px",
        button: "12px",
        sheet: "24px",
        "sheet-top": "24px",
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "12px",
        "2xl": "16px",
        "3xl": "24px",
        full: "9999px",
        pill: "9999px",
        indicator: "3px",
        "2xs": "2px",
        xs: "4px",
      },
      boxShadow: {
        card: "0 1px 3px rgba(0,0,0,0.06)",
        fab: "0 4px 12px rgba(99,102,241,0.3)",
        popup: "0 8px 24px rgba(0,0,0,0.12)",
      },
    },
  },
  plugins: [],
};
