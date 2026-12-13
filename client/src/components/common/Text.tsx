import { Text as RNText, type TextProps } from "react-native";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["display", "h1", "h2", "body", "caption", "micro"] },
      ],
    },
  },
});

type FontWeight = "regular" | "medium" | "semibold" | "bold";

interface Props extends TextProps {
  weight?: FontWeight;
}

const fonts: Record<FontWeight, string> = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
};

// Foundation type scale (Inter, line-height 1.4).
// Map legacy Tailwind size classes onto the closest design token.
const SIZE_MAP: Record<string, string> = {
  "text-xs": "text-micro",
  "text-sm": "text-caption",
  "text-base": "text-body",
  "text-lg": "text-body",
  "text-xl": "text-h2",
  "text-2xl": "text-h1",
  "text-3xl": "text-display",
  "text-4xl": "text-display",
  "text-5xl": "text-display",
  "text-6xl": "text-display",
  "text-7xl": "text-display",
  "text-8xl": "text-display",
  "text-9xl": "text-display",
};

const SIZE_CLASS = /\btext-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl|8xl|9xl)\b/g;
const WEIGHT_CLASS =
  /\bfont-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)\b/g;

function weightFromClassName(className?: string): FontWeight | undefined {
  if (!className) return undefined;
  if (/\bfont-(extrabold|black)\b/.test(className)) return "bold";
  if (/\bfont-bold\b/.test(className)) return "bold";
  if (/\bfont-semibold\b/.test(className)) return "semibold";
  if (/\bfont-medium\b/.test(className)) return "medium";
  if (/\bfont-(normal|light|extralight|thin)\b/.test(className)) return "regular";
  return undefined;
}

export default function Text({ weight, style, className, ...props }: Props) {
  const resolvedWeight = weight ?? weightFromClassName(className) ?? "regular";

  const normalized = (className ?? "")
    .replace(SIZE_CLASS, (match) => SIZE_MAP[match] ?? match)
    .replace(WEIGHT_CLASS, "")
    .replace(/\s+/g, " ")
    .trim();

  const mergedClasses = twMerge("text-text-primary text-body", normalized);

  return (
    <RNText
      {...props}
      className={mergedClasses}
      style={[
        {
          fontFamily: fonts[resolvedWeight],
          includeFontPadding: false,
          textAlignVertical: "center",
        },
        style,
      ]}
    />
  );
}
