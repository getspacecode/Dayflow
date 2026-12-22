import { useCallback, useEffect, useMemo, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Text from "@/components/ui/Text";
import { Animated, Dimensions, Easing, PanResponder, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { ACCENTS } from "@/data/colors";

let show: ((message: string) => void) | null = null;

export function toast(message: string) {
  show?.(message);
}

export function Toaster() {
  const [current, setCurrent] = useState({ id: 0, message: "" });
  const hide = useCallback(() => {
    setCurrent((prev) => ({ ...prev, message: "" }));
  }, []);

  useEffect(() => {
    show = (message) => setCurrent((prev) => ({ id: prev.id + 1, message }));
    return () => {
      show = null;
    };
  }, []);

  if (!current.message) return null;

  return (
    <ToastView key={current.id} message={current.message} onHide={hide} />
  );
}

function ToastView({
  message,
  onHide,
}: {
  message: string;
  onHide: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(1));
  const [position] = useState(() => new Animated.ValueXY());
  const { isDark, accent } = useTheme();
  const accentColor = ACCENTS[accent][isDark ? "dark" : "light"];

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 0,
      duration: 5000,
      easing: Easing.linear,
      useNativeDriver: false,
    });

    animation.start(({ finished }) => {
      if (finished) onHide();
    });

    return () => animation.stop();
  }, [onHide, progress]);

  const panResponder = useMemo(() => {
    const slideOut = (x: number, y: number) => {
      Animated.timing(position, {
        toValue: { x, y },
        duration: 200,
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) onHide();
      });
    };

    const slideBack = () => {
      Animated.spring(position, {
        toValue: { x: 0, y: 0 },
        useNativeDriver: false,
      }).start();
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, { dx, dy }) => {
        const horizontal = Math.abs(dx) > Math.abs(dy);
        position.setValue({
          x: horizontal ? dx : 0,
          y: horizontal ? 0 : Math.min(dy, 0),
        });
      },
      onPanResponderRelease: (_, { dx, dy }) => {
        const horizontal = Math.abs(dx) > Math.abs(dy);
        const tapped = Math.abs(dx) < 5 && Math.abs(dy) < 5;
        const screenWidth = Dimensions.get("window").width;

        if (tapped) slideOut(0, -200);
        else if (horizontal && Math.abs(dx) > 80)
          slideOut(Math.sign(dx) * screenWidth, 0);
        else if (!horizontal && dy < -30) slideOut(0, -200);
        else slideBack();
      },
      onPanResponderTerminate: slideBack,
    });
  }, [onHide, position]);

  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={{
        position: "absolute",
        top: insets.top + 8,
        left: 16,
        right: 16,
        transform: position.getTranslateTransform(),
      }}
    >
      <View
        className={`rounded-card px-4 overflow-hidden border ${
          isDark ? "bg-surface border-border" : "bg-text-primary border-transparent"
        }`}
      >
        <Text className="py-4 text-body text-on-accent">{message}</Text>
        <Animated.View
          style={{ width, height: 2, backgroundColor: accentColor }}
        />
      </View>
    </Animated.View>
  );
}
