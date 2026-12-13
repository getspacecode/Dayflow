import { Tag } from "@/api/tag";
import { AddButton, BackButton, Group, Input } from "@/components";
import Text from "@/components/ui/Text";
import { getColor } from "@/data";
import { ChevronRight, HashIcon, Plus } from "lucide-react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { gql, useQuery } from "urql";

export default function Tags() {
  const [modal, setModal] = useState(false);
  const [{ data, error, fetching }] = useQuery({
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
  const theme = useColorScheme();
  const hashtagColor = getColor("textSecondary", theme === "dark");
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View>
        <BackButton />
        <View className="absolute top-0 right-4  bg-surface border border-border rounded-full p-2">
          <Pressable onPress={() => setModal(true)}>
            <Plus color={getColor("textPrimary", theme === "dark")} size={24} />
          </Pressable>
        </View>
        <View className="mt-14 gap-5 px-4">
          <Animated.View entering={FadeInDown.duration(400)}>
            <Text weight="bold" className="text-display">
              Tags
            </Text>
          </Animated.View>
          <Group className="">
            {data?.tags.map((t: Tag, idx: number) => (
              <Animated.View
                key={idx}
                entering={FadeInDown.delay(60 + idx * 40).duration(400)}
                className="flex-row justify-between items-center"
              >
                <View className="flex-row items-center gap-4">
                  <HashIcon size={20} color={hashtagColor} />
                  <Text className="text-body">{t.name}</Text>
                </View>
                <View className="flex-row gap-2 items-center">
                  <Text className="text-text-secondary">
                    {t.taskCount} items
                  </Text>
                  <ChevronRight size={20} color={hashtagColor} />
                </View>
              </Animated.View>
            ))}
          </Group>
        </View>
        <Modal visible={modal} transparent animationType="fade">
          <Pressable
            className="flex-1 items-center justify-center bg-black/50 px-6"
            onPress={() => setModal(false)}
          >
            <Pressable
              className="w-full rounded-2xl bg-surface p-5"
              onPress={(e) => e.stopPropagation()}
            >
              <Text weight="semibold" className="mb-4 text-body">
                Create new tag
              </Text>

              <Input placeholder="Tag name" autoFocus />

              <View className="mt-5 flex-row justify-between gap-3">
                <Pressable onPress={() => setModal(false)}>
                  <Text weight="semibold">Cancel</Text>
                </Pressable>

                <Pressable>
                  <Text weight="semibold" className="text-accent">
                    Create
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    </SafeAreaView>
  );
}
