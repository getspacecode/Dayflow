import React from "react";
import { View } from "react-native";
import Svg, { Path, Circle, Polygon } from "react-native-svg";
import { useColorScheme } from "nativewind";
// @ts-ignore
import { palette } from "@/data/colors";

interface IconProps {
  size?: number;
  hasBackground?: boolean;
  className?: string;
}

function getColors(isDark: boolean) {
  const theme = isDark ? palette.dark : palette.light;
  return {
    task: theme.task || palette.light.task,
    event: theme.event || palette.light.event,
    reminder: theme.reminder || palette.light.reminder,
    habit: theme.habit || palette.light.habit,
    note: theme.note || palette.light.note,
    goal: theme.goal || palette.light.goal,
  };
}

function hexToRgba(hex: string, opacity: number = 0.15) {
  const bigint = parseInt(hex.replace("#", ""), 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

// The wrapper using the exact rounded squircle from the image
function IconWrapper({
  children,
  size,
  color,
  hasBackground,
  className,
}: {
  children: React.ReactNode;
  size: number;
  color: string;
  hasBackground?: boolean;
  className?: string;
}) {
  return (
    <View
      className={`items-center justify-center rounded-xl ${className || ""}`}
      style={{
        width: hasBackground ? size * 1.2 : size,
        height: hasBackground ? size * 1.2 : size,
        backgroundColor: hasBackground ? hexToRgba(color, 0.15) : "transparent",
        borderRadius: hasBackground ? 12 : 0,
      }}
    >
      {children}
    </View>
  );
}

// 1. Projects (Solid Folder)
export function ProjectsIcon({
  size = 24,
  hasBackground,
  className,
}: IconProps) {
  const { colorScheme } = useColorScheme();
  const color = getColors(colorScheme === "dark").task;

  return (
    <IconWrapper
      size={size}
      color={color}
      hasBackground={hasBackground}
      className={className}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <Path d="M 4 7 C 4 5.895 4.895 5 6 5 H 9 L 11 7 H 18 C 19.105 7 20 7.895 20 9 V 17 C 20 18.105 19.105 19 18 19 H 6 C 4.895 19 4 18.105 4 17 V 7 Z" />
      </Svg>
    </IconWrapper>
  );
}

// 2. Areas (Solid Layers)
export function AreasIcon({ size = 24, hasBackground, className }: IconProps) {
  const { colorScheme } = useColorScheme();
  const color = getColors(colorScheme === "dark").event;

  return (
    <IconWrapper
      size={size}
      color={color}
      hasBackground={hasBackground}
      className={className}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M 12 4 L 20 8 L 12 12 L 4 8 L 12 4 Z" fill={color} />
        <Path
          d="M 4 12 L 12 16 L 20 12"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M 4 16 L 12 20 L 20 16"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </IconWrapper>
  );
}

// 3. Tags (Solid Tag)
export function TagsIcon({ size = 24, hasBackground, className }: IconProps) {
  const { colorScheme } = useColorScheme();
  const color = getColors(colorScheme === "dark").note;

  return (
    <IconWrapper
      size={size}
      color={color}
      hasBackground={hasBackground}
      className={className}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M 20 12 L 14 6 H 6 V 14 L 12 20 L 20 12 Z" fill={color} />
        <Circle cx="9" cy="9" r="2" fill="white" />
      </Svg>
    </IconWrapper>
  );
}

// 4. Habits (Solid Repeat)
export function HabitsIcon({ size = 24, hasBackground, className }: IconProps) {
  const { colorScheme } = useColorScheme();
  const color = getColors(colorScheme === "dark").habit;

  return (
    <IconWrapper
      size={size}
      color={color}
      hasBackground={hasBackground}
      className={className}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M 7 8 H 17 C 18.105 8 19 8.895 19 10 V 12"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <Polygon points="17,6 20,8 17,10" fill={color} />
        <Path
          d="M 17 16 H 7 C 5.895 16 5 15.105 5 14 V 12"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <Polygon points="7,18 4,16 7,14" fill={color} />
      </Svg>
    </IconWrapper>
  );
}

// 5. Notes (Solid Document)
export function NotesIcon({ size = 24, hasBackground, className }: IconProps) {
  const { colorScheme } = useColorScheme();
  const color = getColors(colorScheme === "dark").note;

  return (
    <IconWrapper
      size={size}
      color={color}
      hasBackground={hasBackground}
      className={className}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M 6 4 H 14 L 18 8 V 20 H 6 V 4 Z" fill={color} />
        <Path d="M 14 4 V 8 H 18" fill="white" opacity="0.3" />
      </Svg>
    </IconWrapper>
  );
}

// 6. Goals (Solid Target)
export function GoalsIcon({ size = 24, hasBackground, className }: IconProps) {
  const { colorScheme } = useColorScheme();
  const color = getColors(colorScheme === "dark").goal;

  return (
    <IconWrapper
      size={size}
      color={color}
      hasBackground={hasBackground}
      className={className}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="8" stroke={color} strokeWidth="2" />
        <Circle cx="12" cy="12" r="4" stroke={color} strokeWidth="2" />
        <Circle cx="12" cy="12" r="1.5" fill={color} />
      </Svg>
    </IconWrapper>
  );
}
