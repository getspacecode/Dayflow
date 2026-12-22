import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { router } from "expo-router";
import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";

function NotFoundIllustration() {
  const { isDark } = useTheme();
  const line = getColor("textSecondary", isDark);
  const accent = getColor("accent", isDark);

  return (
    <View className="w-full items-center justify-center">
      <Svg width="100%" height={170} viewBox="0 0 320 170" fill="none">
        <Line x1="18" y1="98" x2="124" y2="98" stroke={line} strokeWidth="2" />
        <Line x1="146" y1="98" x2="164" y2="80" stroke={line} strokeWidth="2" />

        <Circle cx="56" cy="98" r="8" stroke={accent} strokeWidth="3" fill="none" />
        <Rect
          x="86"
          y="85"
          width="26"
          height="26"
          rx="7"
          stroke="#10B981"
          strokeWidth="3"
          fill="none"
        />

        <Line x1="160" y1="132" x2="160" y2="152" stroke={accent} strokeWidth="3" strokeDasharray="4 7" />
        <Line x1="160" y1="34" x2="160" y2="46" stroke={accent} strokeWidth="3" strokeDasharray="4 7" />
        <Circle cx="160" cy="24" r="6" fill={accent} />

        <Path d="M 188 118 L 206 98 H 302" stroke={line} strokeWidth="2" fill="none" />
        <Rect
          x="249"
          y="89"
          width="18"
          height="18"
          rx="2"
          transform="rotate(45 258 98)"
          stroke="#F59E0B"
          strokeWidth="3"
          fill="none"
        />
      </Svg>
    </View>
  );
}

export default function NotFound() {
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 items-center justify-center px-6">
        <NotFoundIllustration />

        <Text
          weight="semibold"
          className="text-h1 text-text-primary text-center mt-10"
        >
          This page doesn&apos;t exist
        </Text>
        <Text className="text-text-secondary text-body text-center mt-3">
          It may have been moved or deleted.
        </Text>

        <View className="items-center mt-8">
          <View className="w-48">
            <Text
              weight="semibold"
              onPress={() => router.replace("/(tabs)" as any)}
              className="text-on-accent text-body text-center bg-accent rounded-card py-3 overflow-hidden"
            >
              Go to Today
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
