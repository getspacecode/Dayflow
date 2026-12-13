import { Area } from "@/api/area";
import BackButton from "@/components/layout/BackButton";
import Text from "@/components/common/Text";
import { getColor, withOpacity } from "@/data/colors";
import { projectIcons } from "@/data/icons";
import { router } from "expo-router";
import { ChevronRight, Folder, Plus } from "lucide-react-native";
import { gql, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  ActivityIndicator,
  Pressable,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";

const AreasQuery = gql`
  query AreasList {
    areas {
      id
      name
      color
      icon
      projectsCount
      openItemsCount
      projects {
        id
        color
      }
    }
  }
`;

type AreasListData = { areas: Area[] };

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function AreaCard({ area }: { area: Area }) {
  const theme = useColorScheme();
  const Icon = projectIcons.find((i) => i.id === area.icon)?.icon ?? Folder;
  const projects = area.projects ?? [];
  const subtitle = [
    plural(area.projectsCount ?? projects.length, "project"),
    `${area.openItemsCount ?? 0} open ${area.openItemsCount === 1 ? "item" : "items"}`,
  ].join(", ");

  return (
    <Pressable
      onPress={() => router.push(`/(tabs)/profile/areas/${area.id}`)}
      className="p-4 rounded-2xl border border-border bg-surface flex-row items-center justify-between active:opacity-70"
    >
      <View className="flex-row items-center gap-4 flex-1">
        <View
          style={{ backgroundColor: withOpacity(area.color, 0.2) }}
          className="w-14 h-14 rounded-xl items-center justify-center"
        >
          <Icon size={28} color={area.color} />
        </View>
        <View className="flex-1">
          <Text weight="semibold" className="text-h2">
            {area.name}
          </Text>
          <Text className="text-text-secondary text-caption mt-1">
            {subtitle}
          </Text>
        </View>
      </View>
      <View className="items-center gap-2">
        {projects.length > 0 && (
          <View className="flex-row gap-1">
            {projects.slice(0, 4).map((project) => (
              <View
                key={project.id}
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: project.color }}
              />
            ))}
          </View>
        )}
        <ChevronRight
          size={20}
          color={getColor("textSecondary", theme === "dark")}
        />
      </View>
    </Pressable>
  );
}

export default function Areas() {
  const theme = useColorScheme();
  const [{ data, fetching }, reexecute] = useQuery<AreasListData>({
    query: AreasQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);
  const areas = data?.areas;
  const isLoading = fetching && !areas;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="p-4 flex-1">
        <BackButton />

        <Pressable
          onPress={() => router.push("/(modals)/add-area")}
          className="absolute top-0 right-4 border p-2 border-border bg-surface rounded-full active:opacity-60"
        >
          <Plus color={getColor("textPrimary", theme === "dark")} size={20} />
        </Pressable>

        <Animated.View entering={FadeInDown.duration(400)} className="mt-12">
          <Text weight="bold" className="text-display">
            Areas
          </Text>
        </Animated.View>

        {isLoading ? (
          <ActivityIndicator className="mt-10" />
        ) : (
          <View className="gap-3 mt-6">
            {areas?.length ? (
              areas.map((area, index) => (
                <Animated.View
                  key={area.id}
                  entering={FadeInDown.delay(60 + index * 40).duration(400)}
                >
                  <AreaCard area={area} />
                </Animated.View>
              ))
            ) : (
              <Text className="text-text-secondary text-body text-center mt-10">
                No areas yet.
              </Text>
            )}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
