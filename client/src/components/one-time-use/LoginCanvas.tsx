import React from "react";
import { View } from "react-native";
import Svg, { Line, Circle, Rect, Polygon, Path } from "react-native-svg";
import { useColorScheme } from "nativewind";

export default function LoginCanvas() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const colors = {
    line: isDark ? "#2A2A33" : "#E5E7EB", // border color from your config
    purple: isDark ? "#818CF8" : "#6366F1", // accent
    green: "#10B981",
    pink: "#EC4899",
    lightGreen: isDark ? "#065F46" : "#A7F3D0", // darker in dark mode
    orange: "#F59E0B",
    blue: "#06B6D4",
  };

  return (
    <View className="w-full h-[120px] items-center justify-center">
      <Svg width="100%" height="100%" viewBox="0 0 350 120" fill="none">
        {/* Horizontal background line */}
        <Line
          x1="30"
          y1="60"
          x2="320"
          y2="60"
          stroke={colors.line}
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* 1. Purple Dot & Vertical Line */}
        <Line
          x1="70"
          y1="20"
          x2="70"
          y2="100"
          stroke={colors.purple}
          strokeWidth="3"
        />
        <Circle cx="70" cy="20" r="7" fill={colors.purple} />

        {/* 2. Green Rounded Rectangle */}
        <Rect
          x="90"
          y="35"
          width="62"
          height="50"
          rx="14"
          fill={colors.green}
        />

        {/* 3. Pink Circle (ring) */}
        <Circle
          cx="180"
          cy="60"
          r="10"
          stroke={colors.pink}
          strokeWidth="5"
          fill={isDark ? "#0F0F12" : "#FAFAFA"} // Match your background color so it cuts out the line
        />

        {/* 4. Light Green Rounded Rectangle */}
        <Rect
          x="215"
          y="35"
          width="38"
          height="50"
          rx="14"
          fill={colors.lightGreen}
        />

        {/* 5. Orange Diamond */}
        <Polygon points="275,50 285,60 275,70 265,60" fill={colors.orange} />

        {/* 6. Blue Flag */}
        <Path
          d="M 305 45 L 320 45 L 320 75 L 305 65 Z" // approximate flag shape
          fill={colors.blue}
        />
        <Line
          x1="305"
          y1="40"
          x2="305"
          y2="70"
          stroke={colors.blue}
          strokeWidth="2"
        />

        {/* Far left small empty circle on the line */}
        <Circle
          cx="45"
          cy="60"
          r="6"
          stroke={colors.purple}
          strokeWidth="3"
          fill={isDark ? "#0F0F12" : "#FAFAFA"}
        />
      </Svg>
    </View>
  );
}
