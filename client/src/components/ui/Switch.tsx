import { useEffect, useState } from "react";
import { Animated, Pressable } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { ACCENTS, getColor } from "@/data/colors";

const WIDTH = 48;
const HEIGHT = 26;
const THUMB_SIZE = 22;
const PADDING = 2;
const TRAVEL = WIDTH - THUMB_SIZE - PADDING * 2;

export default function Switch({
  value,
  onValueChange,
  disabled = false,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void | Promise<void>;
  disabled?: boolean;
}) {
  const { isDark, accent } = useTheme();
  const [translateX] = useState(
    () => new Animated.Value(value ? TRAVEL : 0),
  );

  useEffect(() => {
    Animated.timing(translateX, {
      toValue: value ? TRAVEL : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [value, translateX]);

  const activeColor = ACCENTS[accent][isDark ? "dark" : "light"];
  const inactiveColor = getColor("border", isDark);

  return (
    <Pressable
      onPress={() => {
        if (!disabled) void onValueChange(!value);
      }}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      style={{
        width: WIDTH,
        height: HEIGHT,
        marginVertical: -3,
        borderRadius: HEIGHT / 2,
        padding: PADDING,
        justifyContent: "center",
        backgroundColor: value ? activeColor : inactiveColor,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Animated.View
        style={{
          width: THUMB_SIZE,
          height: THUMB_SIZE,
          borderRadius: THUMB_SIZE / 2,
          backgroundColor: "#FFFFFF",
          transform: [{ translateX }],
          shadowColor: "#000000",
          shadowOpacity: 0.15,
          shadowRadius: 2,
          shadowOffset: { width: 0, height: 1 },
          elevation: 2,
        }}
      />
    </Pressable>
  );
}
