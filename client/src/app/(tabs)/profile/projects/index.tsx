import { Project } from "@/api/project";
import BackButton from "@/components/layout/BackButton";
import Text from "@/components/common/Text";
import { getColor } from "@/data/colors";
import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import { gql, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  ActivityIndicator,
  Pressable,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { ProjectComponent } from "@/components";

const ProjectsQuery = gql`
  query ProjectsList {
    projects {
      id
      title
      color
      area {
        name
      }
      tasks {
        completed
      }
    }
  }
`;

type ProjectsListData = { projects: Project[] };

export default function Projects() {
  const theme = useColorScheme();
  const [{ data, error: err, fetching }, reexecute] =
    useQuery<ProjectsListData>({
      query: ProjectsQuery,
      requestPolicy: "network-only",
    });
  useFocusRefresh(reexecute);
  if (err) console.error(err);
  return (
    <SafeAreaView className="bg-bg flex-1">
      <View className="flex-1 p-4">
        <BackButton />
        <Pressable
          onPress={() => router.push("/(modals)/add-project")}
          className="absolute top-0 right-4 border p-2 border-border bg-surface rounded-full"
        >
          <Plus color={getColor("textPrimary", theme === "dark")} />
        </Pressable>
        <Animated.View entering={FadeInDown.duration(400)} className="mt-12">
          <Text weight="bold" className="text-display">
            Projects
          </Text>
        </Animated.View>
        <View className="gap-3 mt-7">
          {fetching && !data ? (
            <ActivityIndicator className="mt-4" />
          ) : data?.projects.length ? (
            data.projects.map((p, index) => (
              <Animated.View
                key={p.id}
                entering={FadeInDown.delay(60 + index * 40).duration(400)}
              >
                <Pressable
                  className="active:bg-border"
                  onPress={() => router.push(`/(tabs)/profile/projects/${p.id}`)}
                >
                  <ProjectComponent project={p} />
                </Pressable>
              </Animated.View>
            ))
          ) : (
            <Text className="text-text-secondary text-body mt-4">
              No projects yet.
            </Text>
          )}
        </View>
        <Animated.View entering={FadeIn.delay(260).duration(400)}>
          <Text className="text-center text-text-secondary text-caption mt-6">
            Each segment is one item.
          </Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}
