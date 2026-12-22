import { Project } from "@/api/project";
import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import { router } from "expo-router";
import { gql, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { ActivityIndicator, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { ProjectCard } from "@/components";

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
        <Header
          title="Projects"
          add={{ enabled: true, fn: () => router.push("/(modals)/add-project") }}
        />
        <View className="gap-3 mt-6">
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
                  <ProjectCard project={p} />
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
          <Text className="text-center text-text-secondary text-caption mt-8">
            Each segment is one item.
          </Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}
