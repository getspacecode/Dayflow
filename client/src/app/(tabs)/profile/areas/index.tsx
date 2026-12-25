import { Area } from "@/api/area";
import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { getColor, withOpacity } from "@/data/colors";
import { projectIcons } from "@/data/icons";
import { router } from "expo-router";
import { ChevronRight, Folder } from "lucide-react-native";
import { gql, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  ActivityIndicator,
  Pressable,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealSide } from "@/utils/animations";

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
  const pCount = area.projectsCount ?? projects.length;
  const subtitle = [
    pCount === 0 ? "No projects" : plural(pCount, "project"),
    `${area.openItemsCount ?? 0} open ${area.openItemsCount === 1 ? "item" : "items"}`,
  ].join(", ");

  return (
    <Pressable
      onPress={() => router.push(`/(tabs)/profile/areas/${area.id}`)}
      className="p-4 rounded-card border border-border bg-surface flex-row items-center justify-between active:opacity-70"
    >
      <View className="flex-row items-center gap-4 flex-1">
        <View
          style={{ backgroundColor: withOpacity(area.color, 0.2) }}
          className="w-14 h-14 rounded-card items-center justify-center"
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
      <View className="items-end gap-3">
        {projects.length > 0 && (
          <View className="flex-row gap-1.5">
            {projects.slice(0, 4).map((project) => (
              <View
                key={project.id}
                className="w-2 h-2 rounded-indicator"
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
  const [{ data, error, fetching }, reexecute] = useQuery<AreasListData>({
    query: AreasQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);
  const areas = data?.areas;
  const isLoading = fetching && !areas;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="p-4 flex-1">
        <Header
          title="Areas"
          add={{ enabled: true, fn: () => router.push("/(modals)/add-area") }}
        />

        {isLoading ? (
          <ActivityIndicator className="mt-10" />
        ) : error && !areas ? (
          <ErrorState
            message="We couldn't load your areas."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : (
          <View className="gap-3 mt-6">
            {areas?.length ? (
              areas.map((area, index) => (
                <Animated.View
                  key={area.id}
                  entering={revealSide(60 + index * 40, "right")}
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
