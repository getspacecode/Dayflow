import { Pressable, View } from "react-native";
import { AlertCircle, RefreshCw } from "lucide-react-native";

import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";

export default function ErrorState({
  message = "Something went wrong. Please try again.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  const { isDark } = useTheme();
  const danger = getColor("danger", isDark);

  return (
    <View className="items-center justify-center px-6 py-12">
      <View
        className="w-16 h-16 rounded-pill items-center justify-center"
        style={{ backgroundColor: withOpacity(danger, 0.12) }}
      >
        <AlertCircle size={28} color={danger} />
      </View>
      <Text
        weight="semibold"
        className="text-h2 text-text-primary text-center mt-4"
      >
        Could not load this
      </Text>
      <Text className="text-body text-text-secondary text-center mt-2">
        {message}
      </Text>
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          className="mt-5 h-12 px-5 rounded-card border border-border bg-surface flex-row items-center gap-2 active:opacity-60"
        >
          <RefreshCw size={16} color={getColor("textPrimary", isDark)} />
          <Text weight="semibold" className="text-body text-text-primary">
            Try again
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
