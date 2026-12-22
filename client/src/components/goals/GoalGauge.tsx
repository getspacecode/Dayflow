import { ReactNode } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withOpacity } from "@/data/colors";

export default function GoalGauge({
  progress,
  width,
  height,
  strokeWidth,
  color,
  children,
  bottomPadding,
}: {
  progress: number;
  width: number;
  height: number;
  strokeWidth: number;
  color: string;
  children?: ReactNode;
  bottomPadding?: number;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const radius = Math.min((width - strokeWidth) / 2, height - strokeWidth);
  const cx = width / 2;
  const cy = height - strokeWidth / 2;
  const startX = cx - radius;
  const angle = Math.PI * (1 - clamped);
  const endX = cx + radius * Math.cos(angle);
  const endY = cy - radius * Math.sin(angle);
  const trackPath = `M ${startX} ${cy} A ${radius} ${radius} 0 0 1 ${
    cx + radius
  } ${cy}`;
  const progressPath = `M ${startX} ${cy} A ${radius} ${radius} 0 0 1 ${endX} ${endY}`;
  const contentBottom = bottomPadding ?? strokeWidth * 0.5;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Path
          d={trackPath}
          stroke={withOpacity(color, 0.2)}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
        />
        {clamped > 0 ? (
          <Path
            d={progressPath}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
          />
        ) : null}
      </Svg>
      {children ? (
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: contentBottom,
            alignItems: "center",
          }}
        >
          {children}
        </View>
      ) : null}
    </View>
  );
}
