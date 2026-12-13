import {
  AreasIcon,
  GoalsIcon,
  HabitsIcon,
  NotesIcon,
  ProjectsIcon,
  TagsIcon,
} from "@/components/decoration/ProfileIcons";
import Text from "@/components/common/Text";
import { getColor } from "@/data/colors";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { RelativePathString, useRouter } from "expo-router";
import { Bell, ChevronRight, Settings } from "lucide-react-native";
import { gql, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ProfilePictureGenerator } from "@/components";

const Query = gql`
  query DashboardStats {
    dashboardStats {
      areasCount
      projectsCount
      tagsCount
    }
  }
`;

export default function Profile() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const router = useRouter();
  const [{ data, error }, reexecute] = useQuery({
    query: Query,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);
  if (error) console.error(error);

  const iconColor = getColor("textSecondary", isDark);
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
      count: 4,
      Icon: HabitsIcon,
      route: "/(tabs)/profile/habits",
    },
    {
      label: "Notes",
      count: 6,
      Icon: NotesIcon,
      route: "/(tabs)/profile/notes",
    },
    {
      label: "Goals",
      count: 3,
      Icon: GoalsIcon,
      route: "/(tabs)/profile/goals",
    },
  ];

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          entering={FadeInDown.duration(400)}
          className="flex-row items-center justify-between"
        >
          <Text weight="bold" className="text-display">
            Profile
          </Text>
          <Pressable
            onPress={() => router.push("/(tabs)/profile/settings")}
            className="p-2 border border-border bg-surface active:bg-border rounded-full"
          >
            <Settings color={getColor("textPrimary", isDark)} />
          </Pressable>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(60).duration(400)}
          className="mt-4 flex-row items-center gap-5"
        >
          <ProfilePictureGenerator name={user?.name ?? "Guest"} />
          <View className="gap-1">
            <Text weight="semibold" className="text-h2">
              {user?.name}
            </Text>
            <Text className="text-text-secondary text-caption">
              {user?.email}
            </Text>
          </View>
        </Animated.View>

        <View className="flex-row flex-wrap justify-between w-full gap-y-3 mt-4">
          {stats.map((stat, index) => (
            <Animated.View
              key={stat.label}
              entering={FadeInDown.delay(180 + index * 60).duration(400)}
              className="w-[31.5%] h-24"
            >
              <Pressable
                onPress={() => router.push(stat.route as RelativePathString)}
                className="bg-surface active:bg-border border border-border rounded-xl p-3 flex-col justify-between w-full h-full"
              >
                <View className="flex-row justify-between items-start">
                  <stat.Icon size={35} hasBackground={true} />
                  <Text weight="semibold" className="text-h2 text-text-primary">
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
          entering={FadeInDown.delay(400).duration(400)}
          className="border border-border bg-surface rounded-md overflow-hidden mt-4"
        >
          <View className="flex-row items-center justify-between px-4 py-4 border-b border-border">
            <View className="flex-row items-center gap-3">
              <Bell size={20} color={iconColor} />
              <Text className="text-body">Reminders</Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Text className="text-text-secondary text-caption">6</Text>
              <ChevronRight size={20} color={iconColor} />
            </View>
          </View>

          <Pressable
            onPress={() => router.push("/(tabs)/profile/settings")}
            className="flex-row items-center justify-between px-4 py-4 active:opacity-60"
          >
            <View className="flex-row items-center gap-3">
              <Settings size={20} color={iconColor} />
              <Text className="text-body">Settings</Text>
            </View>
            <ChevronRight size={20} color={iconColor} />
          </Pressable>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
