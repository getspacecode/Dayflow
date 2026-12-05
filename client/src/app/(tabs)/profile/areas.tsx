import BackButton from "@/components/core/BackButton";
import Text from "@/components/ui/Text";
import ListItem from "@/components/ui/ListItem";
import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { areaApi } from "@/api/area";
import { ProjectsIcon } from "@/components/decoration/ProfileIcons";

export default function Areas() {
  const theme = useColorScheme();
  const { areas, isLoading, error, refetch } = areaApi.useList();

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="p-4 flex-1">
        <BackButton />

        <Pressable
          onPress={() => router.push("/(modals)/add-area")}
          className="absolute top-0 right-6 border p-2 border-border bg-surface rounded-full active:opacity-60"
        >
          <Plus color={theme === "dark" ? "#fff" : "#000"} size={20} />
        </Pressable>

        <View className="mt-12">
          <Text weight="bold" className="text-3xl">
            Areas
          </Text>
        </View>

        {isLoading && areas.length === 0 && (
          <View className="flex-1 justify-center items-center mt-12">
            <ActivityIndicator color="#6366F1" />
          </View>
        )}

        {error && (
          <View className="flex-1 justify-center items-center mt-12 px-6">
            <Text className="text-danger text-center">
              Failed to load areas: {error.message}
            </Text>
          </View>
        )}

        {!isLoading && !error && (
          <FlatList
            data={areas}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingTop: 24, paddingBottom: 16 }}
            ItemSeparatorComponent={() => <View className="h-2" />}
            renderItem={({ item }) => (
              <View className="bg-surface border border-border rounded-xl overflow-hidden">
                <ListItem
                  icon={<ProjectsIcon size={24} hasBackground />}
                  title={item.name}
                  subtitle={item.color}
                  rightElement={
                    <View
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                  }
                  showChevron
                  isLast
                />
              </View>
            )}
            onRefresh={refetch}
            refreshing={isLoading}
            ListEmptyComponent={
              <View className="flex-1 justify-center items-center mt-12">
                <Text className="text-text-secondary text-center">
                  No areas yet.{"\n"}Tap the + button to create one.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}
