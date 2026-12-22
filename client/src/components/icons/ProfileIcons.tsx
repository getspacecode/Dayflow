import React from "react";
import { View } from "react-native";
import Svg, { Path, Circle } from "react-native-svg";
import { useColorScheme } from "nativewind";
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
  const box = hasBackground ? 40 : size;
  return (
    <View
      className={`items-center justify-center rounded-card ${className || ""}`}
      style={{
        width: box,
        height: box,
        backgroundColor: hasBackground ? hexToRgba(color, 0.15) : "transparent",
      }}
    >
      {children}
    </View>
  );
}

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
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M 3 7 C 3 5.895 3.895 5 5 5 H 9 L 11 7 H 19 C 20.105 7 21 7.895 21 9 V 17 C 21 18.105 20.105 19 19 19 H 5 C 3.895 19 3 18.105 3 17 V 7 Z"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </Svg>
    </IconWrapper>
  );
}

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
        <Path
          d="M 12 4 L 20 8 L 12 12 L 4 8 L 12 4 Z"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <Path
          d="M 4 12 L 12 16 L 20 12"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M 4 16 L 12 20 L 20 16"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </IconWrapper>
  );
}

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
        <Path
          d="M 20 12 L 14 6 H 5 V 13 L 11 19 L 20 12 Z"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <Circle cx="9" cy="10" r="1.5" fill={color} />
      </Svg>
    </IconWrapper>
  );
}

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
        <Path
          d="M 15 6 L 19 8 L 15 10"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M 17 16 H 7 C 5.895 16 5 15.105 5 14 V 12"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <Path
          d="M 9 18 L 5 16 L 9 14"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </IconWrapper>
  );
}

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
        <Path
          d="M 6 4 H 14 L 18 8 V 20 H 6 V 4 Z"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <Path
          d="M 14 4 V 8 H 18"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </Svg>
    </IconWrapper>
  );
}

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
