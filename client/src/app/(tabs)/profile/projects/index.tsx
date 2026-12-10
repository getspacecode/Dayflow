import { useProjects } from "@/api/project";
import BackButton from "@/components/core/BackButton";
import Text from "@/components/ui/Text";
import { getColor } from "@/data/colors";
import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Projects() {
  const theme = useColorScheme();
  const { data, error: err, isLoading } = useProjects.useAll();
  if (err) console.error(err);
  return (
    <SafeAreaView className="bg-bg flex-1">
      <View className="flex-1 p-2">
        <BackButton />
        <Pressable
          onPress={() => router.push("/(modals)/add-project")}
          className="absolute top-0 right-6 border p-2 border-border bg-surface rounded-full"
        >
          <Plus color={getColor("textPrimary", theme === "dark")} />
        </Pressable>
        <View className="mt-12">
          <Text weight="bold" className="text-display">
            Projects
          </Text>
        </View>
        <View>
          {data?.map((p) => (
            <View key={p.id}>
              <Text className="text-body">{p.title}</Text>
            </View>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}
