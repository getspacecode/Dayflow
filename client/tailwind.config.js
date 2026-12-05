// tailwind.config.js
const { palette } = require("./src/data/colors");

/** @type {import('tailwindcss').Config} */
module.exports = {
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
        accent: "rgb(var(--color-accent) / <alpha-value>)",
        success: "rgb(var(--color-success) / <alpha-value>)",
        warning: "rgb(var(--color-warning) / <alpha-value>)",
        danger: "rgb(var(--color-danger) / <alpha-value>)",

        // Static colors pulled from colors.js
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
      fontSize: {
        display: [
          "32px",
          { lineHeight: "1.2", fontWeight: "700", letterSpacing: "-0.5px" },
        ],
        h1: [
          "24px",
          { lineHeight: "1.3", fontWeight: "600", letterSpacing: "-0.3px" },
        ],
        h2: [
          "20px",
          { lineHeight: "1.3", fontWeight: "600", letterSpacing: "-0.2px" },
        ],
        body: [
          "16px",
          { lineHeight: "1.4", fontWeight: "400", letterSpacing: "-0.1px" },
        ],
        // ...
      },
      spacing: {
        1: "4px",
        2: "8px",
        3: "12px",
        4: "16px",
        6: "24px",
        8: "32px",
        12: "48px",
      },
      borderRadius: {
        sm: "8px",
        md: "12px",
        lg: "16px",
        pill: "999px",
      },
      boxShadow: {
        card: "0 1px 3px rgba(0,0,0,0.06)",
        fab: "0 4px 12px rgba(99,102,241,0.3)",
      },
    },
  },
  plugins: [],
};
