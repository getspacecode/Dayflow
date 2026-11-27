/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{jsx,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--color-bg) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        border: "rgb(var(--color-border) / <alpha-value>)",
        "text-primary": "rgb(var(--color-text-primary) / <alpha-value>)",
        "text-secondary": "rgb(var(--color-text-secondary) / <alpha-value>)",

        // Semantic (now theme dependent)
        accent: "rgb(var(--color-accent) / <alpha-value>)",
        success: "rgb(var(--color-success) / <alpha-value>)",
        warning: "rgb(var(--color-warning) / <alpha-value>)",
        danger: "rgb(var(--color-danger) / <alpha-value>)",

        // Priority
        p0: "#EF4444",
        p1: "#F59E0B",
        p2: "#3B82F6",
        p3: "#9CA3AF",

        // Item types
        task: "#6366F1",
        event: "#10B981",
        reminder: "#F59E0B",
        habit: "#EC4899",
        note: "#06B6D4",
        goal: "#8B5CF6",

        // Project palette
        "proj-1": "#6366F1",
        "proj-2": "#EC4899",
        "proj-3": "#10B981",
        "proj-4": "#F59E0B",
        "proj-5": "#EF4444",
        "proj-6": "#06B6D4",
        "proj-7": "#8B5CF6",
        "proj-8": "#84CC16", // inside theme.extend.colors
        illustration: {
          line: "#E5E7EB", // Light gray line
          purple: "#6366F1", // Purple dot (matches accent)
          green: "#10B981", // Green rounded rect
          pink: "#EC4899", // Pink circle
          lightGreen: "#34D399", // Light green rounded rect (approx)
          orange: "#F59E0B", // Orange diamond
          blue: "#06B6D4", // Blue flag
        },
      },
      fontFamily: {
        sans: ["Inter", "System"],
      },
      fontSize: {
        display: ["32px", { lineHeight: "1.2", fontWeight: "700" }],
        h1: ["24px", { lineHeight: "1.3", fontWeight: "600" }],
        h2: ["20px", { lineHeight: "1.3", fontWeight: "600" }],
        body: ["16px", { lineHeight: "1.4" }],
        caption: ["13px", { lineHeight: "1.4" }],
        micro: ["11px", { lineHeight: "1.4", fontWeight: "500" }],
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
