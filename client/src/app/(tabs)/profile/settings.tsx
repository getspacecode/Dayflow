import AccentColorSelector from "@/components/selectors/AccentColorSelector";
import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import Switch from "@/components/ui/Switch";
import ThemeSelector from "@/components/selectors/ThemeSelector";
import { getColor } from "@/data/colors";
import { router } from "expo-router";
import { useTheme } from "@/context/ThemeContext";
import { Bell, ChevronRight, GitBranch } from "lucide-react-native";
import { ReactNode, useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealUp } from "@/utils/animations";
import {
  getNotificationPermission,
  requestNotificationPermission,
} from "@/data/notifications";

function Row({
  icon,
  title,
  subtitle,
  right,
  isLast,
  onPress,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  isLast?: boolean;
  onPress?: () => void;
}) {
  return (
    <>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        className="flex-row items-center justify-between px-4 py-4 active:opacity-60"
      >
        <View className="flex-row items-center gap-3 flex-1 pr-3">
          {icon}
          <View className="flex-1">
            <Text className="text-body text-text-primary">{title}</Text>
            {subtitle ? (
              <Text className="text-caption text-text-secondary mt-0.5">
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        <View className="flex-row items-center gap-2">{right}</View>
      </Pressable>
      {!isLast && <View className="h-px bg-border ml-12" />}
    </>
  );
}

export default function Settings() {
  const { isDark } = useTheme();
  const [notifications, setNotifications] = useState(false);
  const iconColor = getColor("textSecondary", isDark);

  useEffect(() => {
    async function checkPermission() {
      const status = await getNotificationPermission();
      setNotifications(status);
    }
    checkPermission();
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        <Header title="Settings" />

        <Animated.View entering={revealUp(60)} className="mt-6">
          <Text weight="semibold" className="text-h2 text-text-primary mb-3">
            Appearance
          </Text>
          <View className="bg-surface border border-border rounded-card p-4">
            <Text className="text-body text-text-primary mb-2">Theme</Text>
            <ThemeSelector />
            <Text className="text-body text-text-primary mt-4 mb-2">Accent</Text>
            <AccentColorSelector />
          </View>
        </Animated.View>

        <Animated.View entering={revealUp(120)} className="mt-6">
          <Text weight="semibold" className="text-h2 text-text-primary mb-3">
            Preferences
          </Text>
          <View className="bg-surface border border-border rounded-card overflow-hidden">
            <Row
              icon={<Bell size={20} color={iconColor} />}
              title="Notifications"
              right={
                <Switch
                  value={notifications}
                  onValueChange={async () => {
                    const status = await requestNotificationPermission();
                    setNotifications(status);
                  }}
                />
              }
              isLast
            />
          </View>
        </Animated.View>

        <Animated.View entering={revealUp(180)} className="mt-6">
          <Text weight="semibold" className="text-h2 text-text-primary mb-3">
            Data
          </Text>
          <View className="bg-surface border border-border rounded-card overflow-hidden">
            <Row
              icon={<GitBranch size={20} color={iconColor} />}
              title="Version Control"
              subtitle="History, branches and cloud sync"
              right={<ChevronRight size={20} color={iconColor} />}
              onPress={() =>
                router.push("/(tabs)/profile/version-control" as any)
              }
              isLast
            />
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
