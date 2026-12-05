import { Text as RNText, type TextProps } from "react-native";
import { twMerge } from "tailwind-merge";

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

export default function Text({
  weight = "regular",
  style,
  className,
  ...props
}: Props) {
  const mergedClasses = twMerge("text-text-primary", className);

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
