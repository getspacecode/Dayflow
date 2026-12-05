import React from "react";
import { View } from "react-native";
import Svg, { Line, Circle, Rect, Polygon, Path } from "react-native-svg";
import { useColorScheme } from "nativewind";

export default function VerifyEmailCanvas() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  // Using the exact colors from your plan.md / tailwind config
  const colors = {
    line: isDark ? "#2A2A33" : "#E5E7EB", // border
    purple: isDark ? "#818CF8" : "#6366F1", // accent
    pink: "#EC4899", // habit
    orange: "#F59E0B", // warning
    envelopeBorder: isDark ? "#4B5563" : "#D1D5DB",
    envelopeFlap: isDark ? "#818CF8" : "#6366F1",
  };

  return (
    <View className="w-full h-[180px] items-center justify-center relative">
      <Svg width="100%" height="100%" viewBox="0 0 350 180" fill="none">
        {/* Left small line/dash */}
        <Line
          x1="50"
          y1="85"
          x2="85"
          y2="85"
          stroke={colors.line}
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Left small dashes below */}
        <Line
          x1="70"
          y1="100"
          x2="95"
          y2="100"
          stroke={colors.line}
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Top-left Pink Ring */}
        <Circle
          cx="70"
          cy="50"
          r="7"
          stroke={colors.pink}
          strokeWidth="4"
          fill="none" // Transparent center
        />

        {/* Main Envelope Box */}
        <Rect
          x="115"
          y="50"
          width="120"
          height="90"
          rx="10"
          stroke={colors.envelopeBorder}
          strokeWidth="3"
          fill="none"
        />

        {/* Envelope Flap (V-shape) */}
        <Path
          d="M 118 55 L 175 100 L 232 55"
          stroke={colors.envelopeFlap}
          strokeWidth="3"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Top-right Purple Ring (small) */}
        <Circle
          cx="265"
          cy="55"
          r="5"
          stroke={colors.purple}
          strokeWidth="3"
          fill="none"
        />

        {/* Right Orange Diamond */}
        <Polygon points="280,95 288,103 280,111 272,103" fill={colors.orange} />
      </Svg>
    </View>
  );
}
