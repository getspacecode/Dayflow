import AccentColorSelector from "@/components/selectors/AccentColorSelector";
import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import Switch from "@/components/ui/Switch";
import ThemeSelector from "@/components/selectors/ThemeSelector";
import { getColor, withOpacity } from "@/data/colors";
import { router } from "expo-router";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import {
  Bell,
  ChevronRight,
  CloudDownload,
  CloudUpload,
  LogOut,
  Trash2,
} from "lucide-react-native";
import BackupSheet, {
  type SyncMode,
} from "@/components/settings/BackupSheet";
import { ReactNode, useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealUp, revealZoom } from "@/utils/animations";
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
    <>
      <Pressable
        onPress={onPress}
        className="flex-row items-center justify-between px-4 py-4 active:opacity-60"
      >
        <View className="flex-row items-center gap-3">
          {icon}
          <Text
            className={`text-body ${danger ? "text-danger" : "text-text-primary"}`}
          >
            {title}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">{right}</View>
      </Pressable>
      {!isLast && <View className="h-px bg-border ml-12" />}
    </>
  );
}

export default function Settings() {
  const { isDark } = useTheme();
  const { logout, isGuest } = useAuth();
  const [notifications, setNotifications] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [syncMode, setSyncMode] = useState<SyncMode | null>(null);

  const iconColor = getColor("textSecondary", isDark);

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
        <Header title="Settings" />

        <Animated.View
          entering={revealUp(60)}
          className="mt-6"
        >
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

        <Animated.View
          entering={revealUp(140)}
          className="mt-6"
        >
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

        <Animated.View
          entering={revealUp(180)}
          className="mt-6"
        >
          <Text weight="semibold" className="text-h2 text-text-primary mb-3">
            Backup & Restore
          </Text>
          <View className="bg-surface border border-border rounded-card overflow-hidden">
            <Row
              icon={<CloudUpload size={20} color={iconColor} />}
              title="Back up to account"
              right={<ChevronRight size={20} color={iconColor} />}
              onPress={() => setSyncMode("backup")}
            />
            <Row
              icon={<CloudDownload size={20} color={iconColor} />}
              title="Restore from account"
              right={<ChevronRight size={20} color={iconColor} />}
              onPress={() => setSyncMode("restore")}
              isLast
            />
          </View>
        </Animated.View>

        {!isGuest ? (
          <>
            <Animated.View
              entering={revealUp(220)}
              className="mt-6"
            >
              <Text weight="semibold" className="text-h2 text-text-primary mb-3">
                Account
              </Text>
              <View className="bg-surface border border-border rounded-card overflow-hidden">
                <Row
                  icon={<Trash2 size={20} color={getColor("danger", isDark)} />}
                  title="Delete account"
                  danger
                  onPress={() => router.push("/(modals)/delete-account")}
                  right={
                    <ChevronRight
                      size={20}
                      color={getColor("danger", isDark)}
                    />
                  }
                  isLast
                />
              </View>
            </Animated.View>

            <Animated.View entering={revealZoom(280)}>
              <Pressable
                onPress={() => setLogoutOpen(true)}
                className="mt-6 w-full h-14 bg-surface border border-border rounded-card flex-row items-center justify-center gap-2 active:opacity-60"
              >
                <LogOut size={20} color={getColor("textPrimary", isDark)} />
                <Text weight="semibold" className="text-body text-text-primary">
                  Log out
                </Text>
              </Pressable>
            </Animated.View>
          </>
        ) : null}
      </ScrollView>

      <BackupSheet
        visible={syncMode !== null}
        mode={syncMode ?? "backup"}
        onClose={() => setSyncMode(null)}
      />

      <Modal
        visible={logoutOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutOpen(false)}
      >
        <Pressable
          onPress={() => setLogoutOpen(false)}
          className="flex-1 bg-overlay items-center justify-center px-8"
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full bg-surface rounded-sheet p-6 items-center"
          >
            <View
              className="w-16 h-16 rounded-pill items-center justify-center mb-4"
              style={{ backgroundColor: withOpacity("#F59E0B", 0.15) }}
            >
              <LogOut size={28} color="#F59E0B" />
            </View>
            <Text weight="semibold" className="text-h1 text-text-primary">
              Log out?
            </Text>
            <Text className="text-text-secondary text-body text-center mt-3">
              You will need to sign in again to access your items.
            </Text>
            <View className="flex-row gap-3 mt-6 w-full">
              <Pressable
                onPress={() => setLogoutOpen(false)}
                className="flex-1 h-14 rounded-card bg-surface border border-border items-center justify-center active:opacity-60"
              >
                <Text weight="semibold" className="text-body text-text-primary">
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  setLogoutOpen(false);
                  await logout();
                }}
                className="flex-1 h-14 rounded-card bg-warning items-center justify-center active:opacity-80"
              >
                <Text weight="semibold" className="text-body text-on-accent">
                  Log out
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
