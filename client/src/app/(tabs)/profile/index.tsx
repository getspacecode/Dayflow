import { useArea } from "@/api/area";
import {
  AreasIcon,
  GoalsIcon,
  HabitsIcon,
  NotesIcon,
  ProjectsIcon,
  TagsIcon,
} from "@/components/decoration/ProfileIcons";
import ProfilePictureGenerator from "@/components/one-time-use/ProfilePictureGenerator";
import Text from "@/components/ui/Text";
import { getColor } from "@/data/colors";
import { useAuth } from "@/context/AuthContext";
import { RelativePathString, useRouter } from "expo-router";
import { Settings } from "lucide-react-native";
import { Pressable, useColorScheme, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Profile() {
  const { user, logout } = useAuth();
  const theme = useColorScheme();
  const router = useRouter();
  const { data, error } = useArea.useCount();
  if (error) console.error(error);
  const stats = [
    {
      label: "Projects",
      count: 4,
      Icon: ProjectsIcon,
      route: "/(tabs)/profile/projects",
    },
    {
      label: "Areas",
      count: data?.count,
      Icon: AreasIcon,
      route: "/(tabs)/profile/areas",
    },
    { label: "Tags", count: 6, Icon: TagsIcon, route: "/(tabs)/profile/tags" },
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
      <View className="p-2">
        <View className="flex-row items-center justify-between">
          <Text weight="bold" className="text-display text-center mt-2">
            Profile
          </Text>
          <Pressable
            onPress={() => router.push("/(tabs)/profile/settings")}
            className="p-2 border border-border bg-surface active:bg-border rounded-full"
          >
            <Settings color={getColor("textPrimary", theme === "dark")} />
          </Pressable>
        </View>
        <View className="mt-4 flex-row items-center gap-5">
          <ProfilePictureGenerator name={user?.name ?? "Guest"} />
          <View className="gap-1">
            <Text weight="semibold" className="text-h2">
              {user?.name}
            </Text>
            <Text className="text-text-secondary text-caption">
              {user?.email}
            </Text>
          </View>
        </View>
        <View className="border border-border p-4 bg-surface rounded-md mt-6">
          <Text>Done this week and other stuff view will implement later</Text>
        </View>
        <View className="flex-row flex-wrap justify-between w-full gap-y-3 mt-4">
          {stats.map((stat) => (
            <Pressable
              key={stat.label}
              onPress={() => router.push(stat.route as RelativePathString)}
              className="bg-surface active:bg-border border border-border rounded-xl p-3 flex-col justify-between aspect-square w-[31%]"
            >
              <View className="flex-row justify-between items-start">
                <stat.Icon size={48} hasBackground={true} />
                <Text weight="semibold" className="text-body text-text-primary">
                  {stat.count}
                </Text>
              </View>

              <Text className="text-text-primary text-caption mt-2">
                {stat.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}
