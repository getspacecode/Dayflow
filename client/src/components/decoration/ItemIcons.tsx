import React from "react";
import Svg, { Circle, Rect, Path, Polygon } from "react-native-svg";
import { useColorScheme } from "nativewind";
import { palette } from "@/data/colors";

interface IconProps {
  size?: number;
}

// Helper to get color from your palette
function getIconColor(colorKey: keyof typeof palette.light, isDark: boolean) {
  const theme = isDark ? palette.dark : palette.light;
  return theme[colorKey as keyof typeof theme] || palette.light[colorKey];
}

export function TaskIcon({ size = 16 }: IconProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  // Task uses accent (purple)
  const color = getIconColor("accent", isDark);

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="8" stroke={color} strokeWidth="3" />
    </Svg>
  );
}

export function EventIcon({ size = 16 }: IconProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  // Event uses event (green)
  const color = getIconColor("event", isDark);

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="10" y="4" width="4" height="16" rx="2" fill={color} />
    </Svg>
  );
}

export function ReminderIcon({ size = 16 }: IconProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  // Reminder uses warning (orange/amber)
  const color = getIconColor("warning", isDark);

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polygon points="12,4 20,12 12,20 4,12" fill={color} />
    </Svg>
  );
}

export function HabitIcon({ size = 16 }: IconProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  // Habit uses habit (pink)
  const color = getIconColor("habit", isDark);

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="6" stroke={color} strokeWidth="3" />
    </Svg>
  );
}

export function NoteIcon({ size = 16 }: IconProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const color = getIconColor("note", isDark);

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* 
        Top-Left: 6, 5 (Sharp)
        Top-Middle (where cut starts): 12, 5
        Top-Right (where cut ends): 18, 10
        Bottom-Right: 18, 19
        Bottom-Left: 6, 19
      */}
      <Polygon points="6,5 12,5 18,10 18,19 6,19" fill={color} />
    </Svg>
  );
}

export function GoalIcon({ size = 16 }: IconProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  // Goal uses goal (violet)
  const color = getIconColor("goal", isDark);

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Arch shape */}
      <Path
        d="M 4 18 L 4 12 A 8 8 0 0 1 20 12 L 20 18"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}
