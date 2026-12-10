import { useState } from "react";
import {
  View,
  TextInput,
  TextInputProps,
  TouchableOpacity,
} from "react-native";
import { LucideIcon, Eye, EyeOff } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { getColor } from "@/data/colors";

type FontWeight = "regular" | "medium" | "semibold" | "bold";

const fonts: Record<FontWeight, string> = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
};

interface InputProps extends Omit<TextInputProps, "onChange" | "onChangeText"> {
  icon?: LucideIcon;
  isPassword?: boolean;
  onChangeText?: (value: string) => void;
  textClassName?: string;
  dynamicSize?: boolean;
  weight?: FontWeight;
}

export default function Input({
  icon: Icon,
  isPassword,
  className,
  textClassName,
  dynamicSize,
  onChangeText,
  multiline,
  style,
  value,
  weight = "regular",
  ...props
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const iconColor = isFocused
    ? getColor("accent", isDark)
    : colorScheme === "dark"
      ? "#6B7280"
      : "#9CA3AF";

  const placeholderColor = colorScheme === "dark" ? "#6B7280" : "#9CA3AF";

  // Determine if the input is currently empty to handle dynamic size
  const isEmpty = !value || value.length === 0;

  // Base text uses the design body size; grow to H1 while empty when asked.
  const dynamicTextClass = dynamicSize && isEmpty ? "text-h1" : "text-body";

  return (
    <View
      className={`flex-row border rounded-xl px-4 bg-surface ${
        multiline ? "min-h-32 pt-3 pb-3 items-start" : "h-14 items-center"
      } ${isFocused ? "border-accent" : "border-border"} ${className || ""}`}
    >
      {Icon && (
        <View className={multiline ? "mt-1 mr-3" : "mr-3"}>
          <Icon size={20} color={iconColor} />
        </View>
      )}

      <TextInput
        {...props}
        value={value}
        multiline={multiline}
        onChangeText={onChangeText}
        secureTextEntry={isPassword ? !showPassword : false}
        onFocus={(e) => {
          setIsFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          props.onBlur?.(e);
        }}
        placeholderTextColor={placeholderColor}
        textAlignVertical={multiline ? "top" : "center"}
        underlineColorAndroid="transparent"
        style={[
          { fontFamily: fonts[weight], includeFontPadding: false },
          multiline
            ? {
                paddingTop: 6,
                paddingBottom: 0,
              }
            : undefined,
          style,
        ]}
        // Apply the dynamic text class, then the custom textClassName override
        className={`flex-1 text-text-primary ${dynamicTextClass} ${
          textClassName || ""
        } ${multiline ? "min-h-28" : "h-full"}`}
      />

      {isPassword && !multiline && (
        <TouchableOpacity
          onPress={() => setShowPassword(!showPassword)}
          className="pl-3 py-2"
        >
          {showPassword ? (
            <Eye size={20} color={iconColor} />
          ) : (
            <EyeOff size={20} color={iconColor} />
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}
