import { useMemo } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery } from "urql";
import { router } from "expo-router";
import {
  Bell,
  Calendar,
  CheckCheck,
  CheckCircle2,
  Flag,
  Repeat,
  Target,
  Trash2,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { toast } from "@/components/ui/Toast";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  AppNotification,
  DeleteNotificationDocument,
  MarkAllNotificationsReadDocument,
  MarkNotificationReadDocument,
  NotificationsQuery,
} from "@/api/notifications";

const TYPE_ICONS: Record<string, LucideIcon> = {
  task: CheckCircle2,
  event: Calendar,
  reminder: Bell,
  habit: Repeat,
  goal: Target,
};

function timeAgo(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

function groupNotifications(items: AppNotification[]) {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const sections: { title: string; items: AppNotification[] }[] = [];
  const today = items.filter((item) => {
    const time = item.createdAt ? new Date(item.createdAt).getTime() : 0;
    return time >= startOfToday;
  });
  const earlier = items.filter((item) => {
    const time = item.createdAt ? new Date(item.createdAt).getTime() : 0;
    return time < startOfToday;
  });
  if (today.length) sections.push({ title: "Today", items: today });
  if (earlier.length) sections.push({ title: "Earlier", items: earlier });
  return sections;
}

export default function NotificationsScreen() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const secondary = getColor("textSecondary", isDark);
  const border = getColor("border", isDark);

  const [{ data, error, fetching }, reexecute] = useQuery<{
    notifications: AppNotification[];
  }>({
    query: NotificationsQuery,
    requestPolicy: "network-only",
  });
  const [, markRead] = useMutation(MarkNotificationReadDocument);
  const [, markAllRead] = useMutation(MarkAllNotificationsReadDocument);
  const [, deleteNotification] = useMutation(DeleteNotificationDocument);
  useFocusRefresh(reexecute);

  const notifications = useMemo(
    () => data?.notifications ?? [],
    [data?.notifications],
  );
  const sections = useMemo(
    () => groupNotifications(notifications),
    [notifications],
  );
  const unread = notifications.filter((item) => !item.readAt).length;


  const handleRead = async (notification: AppNotification) => {
    if (notification.readAt) return;
    const result = await markRead({ id: notification.id });
    if (result.error) {
      toast("Could not mark notification as read");
      return;
    }
    reexecute({ requestPolicy: "network-only" });
  };

  const handleDelete = async (id: string) => {
    const result = await deleteNotification({ id });
    if (result.error) {
      toast("Could not delete notification");
      return;
    }
    reexecute({ requestPolicy: "network-only" });
  };

  const handleMarkAll = async () => {
    const result = await markAllRead({});
    if (result.error) {
      toast("Could not mark all as read");
      return;
    }
    reexecute({ requestPolicy: "network-only" });
  };

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Notifications" onBack={() => router.back()} />
          <ErrorState
            message="We couldn't load notifications."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          title="Notifications"
          onBack={() => router.back()}
          right={
            unread > 0 ? (
              <Pressable
                onPress={handleMarkAll}
                hitSlop={8}
                className="flex-row items-center gap-1.5 active:opacity-60"
              >
                <CheckCheck size={18} color={accent} />
                <Text weight="semibold" className="text-caption text-accent">
                  Mark all read
                </Text>
              </Pressable>
            ) : undefined
          }
        />

        {fetching && !data ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={accent} />
          </View>
        ) : notifications.length === 0 ? (
          <View className="flex-1 items-center justify-center px-6">
            <View
              className="w-16 h-16 rounded-pill items-center justify-center"
              style={{ backgroundColor: withOpacity(accent, 0.12) }}
            >
              <Bell size={28} color={accent} />
            </View>
            <Text weight="semibold" className="text-h2 text-text-primary mt-4">
              All caught up
            </Text>
            <Text className="text-body text-text-secondary text-center mt-1">
              Updates about tasks, events, reminders and goals will appear here.
            </Text>
          </View>
        ) : (
          <ScrollView
            className="flex-1 mt-5"
            contentContainerStyle={{ paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
          >
            {sections.map((section) => (
              <View key={section.title} className="mb-5">
                <Text
                  weight="semibold"
                  className="text-caption text-text-secondary mb-2"
                >
                  {section.title}
                </Text>
                <View className="bg-surface border border-border rounded-card overflow-hidden">
                  {section.items.map((item, index) => {
                    const Icon = TYPE_ICONS[item.type] ?? Flag;
                    const unreadItem = !item.readAt;
                    return (
                      <View key={item.id}>
                        <Pressable
                          onPress={() => handleRead(item)}
                          className="flex-row items-start gap-3 px-4 py-3.5 active:opacity-70"
                        >
                          <View
                            className="w-9 h-9 rounded-card items-center justify-center mt-0.5"
                            style={{
                              backgroundColor: withOpacity(
                                accent,
                                unreadItem ? 0.16 : 0.08,
                              ),
                            }}
                          >
                            <Icon size={18} color={accent} />
                          </View>
                          <View className="flex-1">
                            <View className="flex-row items-center gap-2">
                              <Text
                                weight={unreadItem ? "semibold" : "medium"}
                                className="text-body text-text-primary flex-1"
                              >
                                {item.title}
                              </Text>
                              {unreadItem ? (
                                <View
                                  className="w-2 h-2 rounded-pill"
                                  style={{ backgroundColor: accent }}
                                />
                              ) : null}
                            </View>
                            <Text
                              className="text-body text-text-secondary mt-0.5"
                              numberOfLines={2}
                            >
                              {item.body}
                            </Text>
                            <Text className="text-caption text-text-secondary mt-1">
                              {timeAgo(item.createdAt)}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => handleDelete(item.id)}
                            hitSlop={8}
                            className="p-1 active:opacity-60"
                          >
                            <Trash2 size={16} color={secondary} />
                          </Pressable>
                        </Pressable>
                        {index !== section.items.length - 1 ? (
                          <View
                            className="h-px ml-16"
                            style={{ backgroundColor: border }}
                          />
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
