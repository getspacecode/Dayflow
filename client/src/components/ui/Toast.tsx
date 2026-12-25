import { useCallback, useEffect, useMemo, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Text from "@/components/ui/Text";
import { Animated, Dimensions, Easing, PanResponder, Pressable, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { ACCENTS } from "@/data/colors";

type ToastOptions = {
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
};

let show: ((message: string, options?: ToastOptions) => void) | null = null;

export function toast(message: string, options?: ToastOptions) {
  show?.(message, options);
}

export function Toaster() {
  const [current, setCurrent] = useState<{
    id: number;
    message: string;
    options?: ToastOptions;
  }>({ id: 0, message: "" });
  const hide = useCallback(() => {
    setCurrent((prev) => ({ ...prev, message: "", options: undefined }));
  }, []);

  useEffect(() => {
    show = (message, options) =>
      setCurrent((prev) => ({ id: prev.id + 1, message, options }));
    return () => {
      show = null;
    };
  }, []);

  if (!current.message) return null;

  return (
    <ToastView
      key={current.id}
      message={current.message}
      options={current.options}
      onHide={hide}
    />
  );
}

function ToastView({
  message,
  options,
  onHide,
}: {
  message: string;
  options?: ToastOptions;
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
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > 6 || Math.abs(dy) > 6,
      onPanResponderMove: (_, { dx, dy }) => {
        const horizontal = Math.abs(dx) > Math.abs(dy);
        position.setValue({
          x: horizontal ? dx : 0,
          y: horizontal ? 0 : Math.min(dy, 0),
        });
      },
      onPanResponderRelease: (_, { dx, dy }) => {
        const horizontal = Math.abs(dx) > Math.abs(dy);
        const screenWidth = Dimensions.get("window").width;

        if (horizontal && Math.abs(dx) > 80)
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
      <Pressable
        onPress={onHide}
        className={`rounded-card px-4 overflow-hidden border ${
          isDark ? "bg-surface border-border" : "bg-text-primary border-transparent"
        }`}
      >
        <View className="flex-row items-center gap-3">
          <Text className="flex-1 py-4 text-body text-on-accent">
            {message}
          </Text>
          {options?.actionLabel && options.onAction ? (
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                onHide();
                void options.onAction?.();
              }}
              hitSlop={8}
              className="px-2 py-2 active:opacity-60"
            >
              <Text
                weight="semibold"
                className="text-body"
                style={{ color: isDark ? accentColor : "#C7D2FE" }}
              >
                {options.actionLabel}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <Animated.View
          style={{ width, height: 2, backgroundColor: accentColor }}
        />
      </Pressable>
    </Animated.View>
  );
}
