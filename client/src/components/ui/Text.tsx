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

export default function Text({ weight = "regular", style, className, ...props }: Props) {
  const mergedClasses = twMerge(
    "text-text-primary text-body",
    className?.replace(/\s+/g, " ").trim()
  );

  return (
    <RNText
      {...props}
      className={mergedClasses}
      style={[
        {
          fontFamily: fonts[weight],
          includeFontPadding: false,
          textAlignVertical: "center",
        },
        style,
      ]}
    />
  );
}
