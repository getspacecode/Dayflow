import { Tag } from "@/api/tag";
import Input from "@/components/ui/Input";
import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import { getColor } from "@/data";
import { useTheme } from "@/context/ThemeContext";
import { ChevronRight, Hash } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { gql, useQuery } from "urql";

export default function Tags() {
  const [modal, setModal] = useState(false);
  const { isDark } = useTheme();
  const [{ data, fetching }] = useQuery({
    query: gql`
      {
        tags {
          name
          taskCount
        }
      }
    `,
    requestPolicy: "network-only",
  });
  const hashtagColor = getColor("textSecondary", isDark);

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          title="Tags"
          add={{ enabled: true, fn: () => setModal(true) }}
        />

        {fetching && !data ? (
          <ActivityIndicator className="mt-10" />
        ) : (
          <ScrollView
            className="mt-6"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 32 }}
          >
            <Animated.View
              entering={FadeInDown.delay(60).duration(400)}
              className="bg-surface border border-border rounded-card overflow-hidden"
            >
              {data?.tags.map((t: Tag, idx: number) => (
                <View key={idx}>
                  <View className="flex-row justify-between items-center px-4 py-4">
                    <View className="flex-row items-center gap-4">
                      <Hash size={20} color={hashtagColor} />
                      <Text className="text-body text-text-primary">
                        {t.name}
                      </Text>
                    </View>
                    <View className="flex-row gap-2 items-center">
                      <Text className="text-text-secondary text-caption">
                        {t.taskCount} items
                      </Text>
                      <ChevronRight size={20} color={hashtagColor} />
                    </View>
                  </View>
                  {idx !== (data?.tags.length ?? 0) - 1 && (
                    <View className="h-px bg-border ml-12" />
                  )}
                </View>
              ))}
              {!data?.tags.length && (
                <Text className="text-text-secondary text-body text-center py-8">
                  No tags yet.
                </Text>
              )}
            </Animated.View>
          </ScrollView>
        )}
      </View>

      <Modal visible={modal} transparent animationType="fade">
        <Pressable
          className="flex-1 items-center justify-center bg-overlay px-4"
          onPress={() => setModal(false)}
        >
          <Pressable
            className="w-full"
            onPress={(e) => e.stopPropagation()}
          >
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : undefined}
              className="rounded-card bg-surface p-5 border border-border gap-4"
            >
              <Text weight="semibold" className="text-h2 text-text-primary">
                New tag
              </Text>

              <Input placeholder="Tag name" autoFocus />

              <View className="flex-row justify-between gap-3">
                <Pressable
                  onPress={() => setModal(false)}
                  className="flex-1 h-12 rounded-card bg-surface border border-border items-center justify-center active:opacity-60"
                >
                  <Text weight="semibold" className="text-text-primary text-body">
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setModal(false)}
                  className="flex-1 h-12 rounded-card bg-accent items-center justify-center active:opacity-80"
                >
                  <Text weight="semibold" className="text-on-accent text-body">
                    Create
                  </Text>
                </Pressable>
              </View>
            </KeyboardAvoidingView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
