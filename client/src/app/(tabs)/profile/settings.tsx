import BackButton from "@/components/layout/BackButton";
import AccentColorSelector from "@/components/ui/AccentColorSelector";
import Text from "@/components/common/Text";
import ThemeSelector from "@/components/ui/ThemeSelector";
import { ACCENTS, getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  Download,
  Globe,
  Trash2,
} from "lucide-react-native";
import { ReactNode, useEffect, useState } from "react";
import { Pressable, ScrollView, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Notifications from "expo-notifications";
async function requestNotificationPermission() {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  return finalStatus === "granted";
}
async function getNotificationsPermission() {
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted";
}
function Row({
  icon,
  title,
  right,
  isLast,
  danger,
  onPress,
}: {
  icon: ReactNode;
  title: string;
  right?: ReactNode;
  isLast?: boolean;
  danger?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center justify-between px-4 py-4 active:opacity-60 ${
        isLast ? "" : "border-b border-border"
      }`}
    >
      <View className="flex-row items-center gap-3">
        {icon}
        <Text className={`text-body ${danger ? "text-danger" : ""}`}>
          {title}
        </Text>
      </View>
      <View className="flex-row items-center gap-2">{right}</View>
    </Pressable>
  );
}

export default function Settings() {
  const { isDark, accent } = useTheme();
  const [notifications, setNotifications] = useState(false);

  const iconColor = getColor("textSecondary", isDark);
  const accentColor = ACCENTS[accent][isDark ? "dark" : "light"];

  const value = (text: string) => (
    <>
      <Text className="text-text-secondary text-body">{text}</Text>
      <ChevronRight size={20} color={iconColor} />
    </>
  );
  useEffect(() => {
    async function checkPermission() {
      const status = await getNotificationsPermission();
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
        <BackButton />
        <Animated.View
          entering={FadeInDown.duration(400)}
          className="mt-1 ml-17"
        >
          <Text weight="bold" className="text-h1">
            Settings
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(60).duration(400)}
          className="mt-6"
        >
          <Text weight="semibold" className="text-h2 mb-3">
            Appearance
          </Text>
          <View className="bg-surface border border-border rounded-md p-4 gap-4">
            <View className="gap-3">
              <Text>Theme</Text>
              <ThemeSelector />
            </View>
            <View className="gap-3">
              <Text>Accent</Text>
              <AccentColorSelector />
            </View>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(140).duration(400)}
          className="mt-6"
        >
          <Text weight="semibold" className="text-h2 mb-3">
            Preferences
          </Text>
          <View className="bg-surface border border-border rounded-md overflow-hidden">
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
                  trackColor={{
                    false: getColor("border", isDark),
                    true: accentColor,
                  }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={getColor("border", isDark)}
                />
              }
            />
            <Row
              icon={<Globe size={20} color={iconColor} />}
              title="Timezone"
              right={value("Europe/Belgrade")}
            />
            <Row
              icon={<CalendarDays size={20} color={iconColor} />}
              title="Calendar sync"
              right={value("Off")}
              isLast
            />
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(220).duration(400)}
          className="mt-6"
        >
          <Text weight="semibold" className="text-h2 mb-3">
            Your data
          </Text>
          <View className="bg-surface border border-border rounded-md overflow-hidden">
            <Row
              icon={<Download size={20} color={iconColor} />}
              title="Export my data"
              right={<ChevronRight size={20} color={iconColor} />}
            />
            <Row
              icon={<Trash2 size={20} color={getColor("danger", isDark)} />}
              title="Delete account"
              danger
              right={
                <ChevronRight size={20} color={getColor("danger", isDark)} />
              }
              isLast
            />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
          <Text className="text-center text-text-secondary text-caption mt-6">
            Calendar sync only reads your calendar.
          </Text>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
