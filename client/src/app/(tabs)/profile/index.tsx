import {
  AreasIcon,
  GoalsIcon,
  HabitsIcon,
  NotesIcon,
  ProjectsIcon,
  TagsIcon,
} from "@/components/icons/ProfileIcons";
import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { getColor, ACCENTS } from "@/data/colors";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { RelativePathString, useRouter } from "expo-router";
import {
  Bell,
  BellRing,
  ChevronRight,
  Settings,
  Wallet,
} from "lucide-react-native";
import { gql, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealSide, revealUp, revealZoom } from "@/utils/animations";
import { ProfilePictureGenerator } from "@/components";
import {
  formatCurrency,
  monthlyBudgetTotals,
  totalBalance,
} from "@/utils/finance";

const Query = gql`
  query DashboardStats {
    dashboardStats {
      areasCount
      projectsCount
      goalsCount
      tagsCount
    }
    tasks {
      completed
      dueAt
    }
    habits {
      id
    }
    reminders {
      id
    }
    notes {
      id
    }
    financeAccounts {
      balance
      includeInTotal
    }
    financeTransactions {
      type
      amount
      occurredAt
    }
    financeBudgets {
      period
      limitAmount
    }
  }
`;

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type StatTask = { completed: boolean; dueAt: string | null };

function mondayIndex(d: Date) {
  return (d.getDay() + 6) % 7;
}

function computeStats(tasks: StatTask[]) {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(startOfWeek.getDate() - mondayIndex(now));
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 7);

  const completedTasks = tasks.filter((t) => t.completed);
  const doneThisWeek = completedTasks.filter((t) => {
    if (!t.dueAt) return false;
    const d = new Date(t.dueAt);
    return d >= startOfWeek && d < endOfWeek;
  }).length;

  const days = new Set(
    completedTasks
      .filter((t) => t.dueAt)
      .map((t) => new Date(t.dueAt as string).toDateString()),
  );
  const dayTimes = Array.from(days)
    .map((d) => new Date(d).getTime())
    .sort((a, b) => a - b);
  let longestStreak = 0;
  let current = 0;
  let prev: number | null = null;
  for (const t of dayTimes) {
    if (prev !== null && t - prev === 24 * 60 * 60 * 1000) {
      current += 1;
    } else {
      current = 1;
    }
    longestStreak = Math.max(longestStreak, current);
    prev = t;
  }

  const done = completedTasks.length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  const weekly = DAY_LABELS.map((label, idx) => {
    const count = completedTasks.filter((t) => {
      if (!t.dueAt) return false;
      const d = new Date(t.dueAt);
      return d >= startOfWeek && d < endOfWeek && mondayIndex(d) === idx;
    }).length;
    return { label, count };
  });

  return { doneThisWeek, longestStreak, percent, weekly };
}

export default function Profile() {
  const { user } = useAuth();
  const { isDark, accent } = useTheme();
  const router = useRouter();
  const [{ data, error }, reexecute] = useQuery({
    query: Query,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const secondary = getColor("textSecondary", isDark);
  const primary = getColor("textPrimary", isDark);
  const accentColor = ACCENTS[accent][isDark ? "dark" : "light"];
  const border = getColor("border", isDark);

  const stats = [
    {
      label: "Projects",
      count: data?.dashboardStats.projectsCount ?? 0,
      Icon: ProjectsIcon,
      route: "/(tabs)/profile/projects",
    },
    {
      label: "Areas",
      count: data?.dashboardStats.areasCount ?? 0,
      Icon: AreasIcon,
      route: "/(tabs)/profile/areas",
    },
    {
      label: "Tags",
      count: data?.dashboardStats.tagsCount ?? 0,
      Icon: TagsIcon,
      route: "/(tabs)/profile/tags",
    },
    {
      label: "Habits",
      count: data?.habits?.length ?? 0,
      Icon: HabitsIcon,
      route: "/(tabs)/profile/habits",
    },
    {
      label: "Notes",
      count: data?.notes?.length ?? 0,
      Icon: NotesIcon,
      route: "/(tabs)/profile/notes",
    },
    {
      label: "Goals",
      count: data?.dashboardStats.goalsCount ?? 0,
      Icon: GoalsIcon,
      route: "/(tabs)/profile/goals",
    },
  ];

  const computed = computeStats((data?.tasks ?? []) as StatTask[]);
  const maxWeekly = Math.max(1, ...computed.weekly.map((d) => d.count));
  const todayIdx = mondayIndex(new Date());
  const financeAccounts = data?.financeAccounts ?? [];
  const financeTransactions = data?.financeTransactions ?? [];
  const financeBudgets = data?.financeBudgets ?? [];
  const now = new Date();
  const financeTotals = monthlyBudgetTotals(
    financeBudgets,
    financeTransactions,
    new Date(now.getFullYear(), now.getMonth(), 1),
  );
  const financeSummary =
    financeTotals.monthly.length > 0
      ? `${formatCurrency(Math.abs(financeTotals.remaining))} ${
          financeTotals.remaining >= 0 ? "left" : "over"
        }`
      : formatCurrency(totalBalance(financeAccounts));

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Profile"
          back={false}
          search={{
            enabled: true,
            fn: () => router.push("/(modals)/search"),
          }}
          right={
            <Pressable
              onPress={() => router.push("/(tabs)/profile/settings")}
              className="w-11 h-11 items-center justify-center border border-border bg-surface active:opacity-60 rounded-pill"
            >
              <Settings size={20} color={primary} />
            </Pressable>
          }
        />

        {error && !data ? (
          <ErrorState
            message="We couldn't load your profile data."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : (
          <>
        <Animated.View
          entering={revealUp(60)}
          className="mt-4"
        >
          <Pressable
            onPress={() => router.push("/(modals)/edit-profile")}
            className="flex-row items-center gap-4 active:opacity-60"
          >
            <ProfilePictureGenerator
              name={user?.name ?? "Guest"}
              photoUrl={user?.profile_photo_url}
            />
            <View className="gap-1 flex-1">
              <View className="flex-row items-center gap-2">
                <Text
                  weight="semibold"
                  className="text-h2 text-text-primary"
                  numberOfLines={1}
                >
                  {user?.name}
                </Text>
                <ChevronRight size={20} color={secondary} />
              </View>
              <Text className="text-text-secondary text-caption" numberOfLines={1}>
                {user?.email}
              </Text>
            </View>
          </Pressable>
        </Animated.View>

        <Animated.View
          entering={revealSide(120, "right")}
          className="bg-surface border border-border rounded-card p-4 mt-4"
        >
          <View className="flex-row justify-between">
            <View className="flex-1">
              <Text weight="bold" className="text-h1 text-text-primary">
                {computed.doneThisWeek}
              </Text>
              <Text className="text-caption text-text-secondary mt-1">
                done this week
              </Text>
            </View>
            <View className="flex-1">
              <Text weight="bold" className="text-h1 text-text-primary">
                {computed.longestStreak}
              </Text>
              <Text className="text-caption text-text-secondary mt-1">
                longest streak
              </Text>
            </View>
            <View className="flex-1">
              <Text weight="bold" className="text-h1 text-text-primary">
                {computed.percent}%
              </Text>
              <Text className="text-caption text-text-secondary mt-1">
                done on time
              </Text>
            </View>
          </View>

          <View className="flex-row justify-between items-end mt-5">
            {computed.weekly.map((day, idx) => {
              const isToday = idx === todayIdx;
              const has = day.count > 0;
              const height = has
                ? Math.max(10, Math.round((day.count / maxWeekly) * 48))
                : 3;
              return (
                <View key={day.label} className="items-center flex-1">
                  <View className="h-14 justify-end items-center">
                    {has && (
                      <Text
                        weight="semibold"
                        className="text-text-primary text-caption mb-1"
                      >
                        {day.count}
                      </Text>
                    )}
                    <View
                      style={{
                        width: 20,
                        height,
                        borderRadius: 3,
                        backgroundColor: has
                          ? accentColor
                          : isToday
                            ? accentColor
                            : border,
                      }}
                    />
                  </View>
                  <Text
                    weight={isToday ? "semibold" : "regular"}
                    className={`text-caption mt-2 ${
                      isToday ? "text-text-primary" : "text-text-secondary"
                    }`}
                  >
                    {day.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </Animated.View>

        <View className="flex-row flex-wrap justify-between gap-y-3 mt-4">
          {stats.map((stat, index) => (
            <Animated.View
              key={stat.label}
              entering={revealZoom(180 + index * 60)}
              className="w-[31.5%] h-28"
            >
              <Pressable
                onPress={() => router.push(stat.route as RelativePathString)}
                className="bg-surface active:opacity-60 border border-border rounded-card p-3 flex-col justify-between w-full h-full"
              >
                <View className="flex-row justify-between items-start">
                  <stat.Icon size={30} hasBackground={true} />
                  <Text weight="bold" className="text-h1 text-text-primary">
                    {stat.count}
                  </Text>
                </View>

                <Text className="text-text-primary text-body mt-2">
                  {stat.label}
                </Text>
              </Pressable>
            </Animated.View>
          ))}
        </View>

        <Animated.View
          entering={revealUp(400)}
          className="border border-border bg-surface rounded-card overflow-hidden mt-4"
        >
          <Pressable
            onPress={() => router.push("/(modals)/notifications")}
            className="flex-row active:opacity-40 items-center justify-between px-4 py-4 border-b border-border mx-0"
          >
            <View className="flex-row items-center gap-3">
              <BellRing size={20} color={secondary} />
              <Text className="text-body text-text-primary">Notifications</Text>
            </View>
            <ChevronRight size={20} color={secondary} />
          </Pressable>

          <Pressable
            onPress={() => router.push("/(tabs)/profile/reminders")}
            className="flex-row active:opacity-40 items-center justify-between px-4 py-4 border-b border-border mx-0"
          >
            <View className="flex-row items-center gap-3">
              <Bell size={20} color={secondary} />
              <Text className="text-body text-text-primary">Reminders</Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Text className="text-text-secondary text-caption">
                {data?.reminders?.length ?? 0}
              </Text>
              <ChevronRight size={20} color={secondary} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(tabs)/profile/finance")}
            className="flex-row items-center justify-between px-4 py-4 border-b border-border active:opacity-60"
          >
            <View className="flex-row items-center gap-3">
              <Wallet size={20} color={secondary} />
              <Text className="text-body text-text-primary">Finance</Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Text className="text-text-secondary text-caption">
                {financeSummary}
              </Text>
              <ChevronRight size={20} color={secondary} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(tabs)/profile/settings")}
            className="flex-row items-center justify-between px-4 py-4 active:opacity-60"
          >
            <View className="flex-row items-center gap-3">
              <Settings size={20} color={secondary} />
              <Text className="text-body text-text-primary">Settings</Text>
            </View>
            <ChevronRight size={20} color={secondary} />
          </Pressable>
        </Animated.View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
