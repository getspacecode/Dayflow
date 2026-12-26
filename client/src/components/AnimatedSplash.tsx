import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

type Props = {
  onFinish: () => void;
};

const WAVES = [
  { color: "#FFFFFF", opacity: 1 },
  { color: "#E0E7FF", opacity: 0.92 },
  { color: "#C7D2FE", opacity: 0.8 },
];

export default function AnimatedSplash({ onFinish }: Props) {
  const { width, height } = useWindowDimensions();

  const backdrop = useSharedValue(0);
  const drift = useSharedValue(0);
  const markScale = useSharedValue(0.55);
  const markOpacity = useSharedValue(0);
  const markFloat = useSharedValue(0);
  const wave1X = useSharedValue(-90);
  const wave2X = useSharedValue(-90);
  const wave3X = useSharedValue(-90);
  const wave1Opacity = useSharedValue(0);
  const wave2Opacity = useSharedValue(0);
  const wave3Opacity = useSharedValue(0);
  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(24);
  const subtitleOpacity = useSharedValue(0);
  const subtitleY = useSharedValue(16);
  const progress = useSharedValue(0);
  const exit = useSharedValue(0);

  useEffect(() => {
    backdrop.value = withTiming(1, {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });
    drift.value = withRepeat(
      withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );

    markOpacity.value = withTiming(1, { duration: 280 });
    markScale.value = withDelay(
      100,
      withSpring(1, { damping: 13, stiffness: 150, mass: 0.8 }),
    );

    wave1Opacity.value = withDelay(220, withTiming(1, { duration: 240 }));
    wave1X.value = withDelay(
      220,
      withSpring(0, { damping: 12, stiffness: 130, mass: 0.9 }),
    );
    wave2Opacity.value = withDelay(340, withTiming(1, { duration: 240 }));
    wave2X.value = withDelay(
      340,
      withSpring(0, { damping: 12, stiffness: 130, mass: 0.9 }),
    );
    wave3Opacity.value = withDelay(460, withTiming(1, { duration: 240 }));
    wave3X.value = withDelay(
      460,
      withSpring(0, { damping: 12, stiffness: 130, mass: 0.9 }),
    );

    markFloat.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );

    titleOpacity.value = withDelay(520, withTiming(1, { duration: 420 }));
    titleY.value = withDelay(
      520,
      withSpring(0, { damping: 15, stiffness: 140 }),
    );
    subtitleOpacity.value = withDelay(700, withTiming(1, { duration: 420 }));
    subtitleY.value = withDelay(
      700,
      withSpring(0, { damping: 15, stiffness: 140 }),
    );
    progress.value = withDelay(
      740,
      withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) }),
    );

    exit.value = withDelay(
      1980,
      withTiming(1, { duration: 420, easing: Easing.in(Easing.cubic) }),
    );
  }, [
    backdrop,
    drift,
    exit,
    markFloat,
    markOpacity,
    markScale,
    progress,
    subtitleOpacity,
    subtitleY,
    titleOpacity,
    titleY,
    wave1Opacity,
    wave1X,
    wave2Opacity,
    wave2X,
    wave3Opacity,
    wave3X,
  ]);

  useEffect(() => {
    const timer = setTimeout(onFinish, 2420);
    return () => clearTimeout(timer);
  }, [onFinish]);

  const rootStyle = useAnimatedStyle(() => ({
    opacity: 1 - exit.value,
    transform: [{ scale: 1 + exit.value * 0.06 }],
  }));

  const blobOneStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value * 0.22,
    transform: [
      { scale: interpolate(drift.value, [0, 1], [1, 1.18]) },
      { translateY: interpolate(drift.value, [0, 1], [0, -28]) },
    ],
  }));

  const blobTwoStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value * 0.18,
    transform: [
      { scale: interpolate(drift.value, [0, 1], [1.12, 0.94]) },
      { translateX: interpolate(drift.value, [0, 1], [0, 24]) },
    ],
  }));

  const blobThreeStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value * 0.14,
    transform: [
      { scale: interpolate(drift.value, [0, 1], [0.92, 1.16]) },
      { translateY: interpolate(drift.value, [0, 1], [0, 22]) },
    ],
  }));

  const markStyle = useAnimatedStyle(() => ({
    opacity: markOpacity.value,
    transform: [
      { scale: markScale.value },
      {
        translateY: interpolate(markFloat.value, [0, 1], [3, -5]) + 0,
      },
    ],
  }));

  const waveOneStyle = useAnimatedStyle(() => ({
    opacity: wave1Opacity.value,
    transform: [
      { translateX: wave1X.value },
      {
        translateY:
          interpolate(markFloat.value, [0, 1], [2, -2]) +
          interpolate(wave1X.value, [-90, 0], [12, 0]),
      },
    ],
  }));

  const waveTwoStyle = useAnimatedStyle(() => ({
    opacity: wave2Opacity.value,
    transform: [
      { translateX: wave2X.value },
      {
        translateY:
          interpolate(markFloat.value, [0, 1], [-1, 2]) +
          interpolate(wave2X.value, [-90, 0], [12, 0]),
      },
    ],
  }));

  const waveThreeStyle = useAnimatedStyle(() => ({
    opacity: wave3Opacity.value,
    transform: [
      { translateX: wave3X.value },
      {
        translateY:
          interpolate(markFloat.value, [0, 1], [3, -1]) +
          interpolate(wave3X.value, [-90, 0], [12, 0]),
      },
    ],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
    transform: [{ translateY: subtitleY.value }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
    width: interpolate(progress.value, [0, 1], [0, 72]),
  }));

  const waveStyles = [waveOneStyle, waveTwoStyle, waveThreeStyle];

  return (
    <Animated.View
      style={[styles.root, rootStyle]}
      pointerEvents="auto"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <StatusBar style="light" />
      <View
        style={[
          styles.blob,
          styles.blobOne,
          { width: width * 0.95, height: width * 0.95 },
        ]}
        pointerEvents="none"
      >
        <Animated.View style={[StyleSheet.absoluteFill, blobOneStyle]}>
          <View style={styles.blobFill} />
        </Animated.View>
      </View>
      <View
        style={[
          styles.blob,
          styles.blobTwo,
          { width: width * 0.8, height: width * 0.8 },
        ]}
        pointerEvents="none"
      >
        <Animated.View style={[StyleSheet.absoluteFill, blobTwoStyle]}>
          <View style={[styles.blobFill, styles.blobFillPink]} />
        </Animated.View>
      </View>
      <View
        style={[
          styles.blob,
          styles.blobThree,
          { width: width * 0.7, height: width * 0.7 },
        ]}
        pointerEvents="none"
      >
        <Animated.View style={[StyleSheet.absoluteFill, blobThreeStyle]}>
          <View style={[styles.blobFill, styles.blobFillCyan]} />
        </Animated.View>
      </View>

      <View
        style={[styles.center, { paddingTop: height * 0.04 }]}
        pointerEvents="none"
      >
        <Animated.View style={[styles.markCard, markStyle]}>
          <View style={styles.markInner}>
            {WAVES.map((wave, index) => (
              <Animated.View
                key={wave.color}
                style={[styles.waveRow, waveStyles[index]]}
              >
                <Svg width="100%" height="100%" viewBox="0 0 160 40">
                  <Path
                    d="M 10 24 C 30 6 50 6 72 20 C 94 34 118 34 150 14"
                    stroke={wave.color}
                    strokeOpacity={wave.opacity}
                    strokeWidth="13"
                    strokeLinecap="round"
                    fill="none"
                  />
                </Svg>
              </Animated.View>
            ))}
          </View>
        </Animated.View>

        <Animated.Text style={[styles.title, titleStyle]}>Dayflow</Animated.Text>
        <Animated.Text style={[styles.subtitle, subtitleStyle]}>
          Plan. Focus. Flow.
        </Animated.Text>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, progressStyle]} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    elevation: 999,
    backgroundColor: "#6366F1",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  blob: {
    position: "absolute",
    borderRadius: 9999,
  },
  blobOne: {
    top: -160,
    left: -180,
  },
  blobTwo: {
    bottom: -140,
    right: -180,
  },
  blobThree: {
    top: "38%",
    right: -190,
  },
  blobFill: {
    flex: 1,
    borderRadius: 9999,
    backgroundColor: "#A5B4FC",
  },
  blobFillPink: {
    backgroundColor: "#EC4899",
  },
  blobFillCyan: {
    backgroundColor: "#22D3EE",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  markCard: {
    width: 196,
    height: 196,
    borderRadius: 54,
    backgroundColor: "rgba(255,255,255,0.10)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#312E81",
    shadowOpacity: 0.28,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 16 },
  },
  markInner: {
    width: 142,
    gap: 8,
  },
  waveRow: {
    width: 142,
    height: 34,
  },
  title: {
    marginTop: 28,
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 36,
    letterSpacing: -0.8,
    includeFontPadding: false,
  },
  subtitle: {
    marginTop: 4,
    color: "rgba(255,255,255,0.82)",
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  progressTrack: {
    marginTop: 26,
    width: 72,
    height: 4,
    borderRadius: 9999,
    backgroundColor: "rgba(255,255,255,0.22)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 9999,
    backgroundColor: "#FFFFFF",
  },
});
