import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router } from "expo-router";
import { gql, useMutation } from "urql";

import ModalHeader from "@/components/ui/ModalHeader";
import Input from "@/components/ui/Input";
import ColorPicker from "@/components/selectors/ColorPicker";
import IconPicker from "@/components/selectors/IconPicker";
import Text from "@/components/ui/Text";
import { toast } from "@/components/ui/Toast";
import { projectIcons, IconData } from "@/data/icons";
import { PROJECT_PALETTE, withOpacity } from "@/data/colors";

const CreateAreaDocument = gql`
  mutation CreateArea($name: String!, $color: String!, $icon: String!) {
    createArea(name: $name, color: $color, icon: $icon) {
      id
    }
  }
`;

type CreateAreaData = { createArea: { id: string } };
type CreateAreaVars = { name: string; color: string; icon: string };

export default function AddArea() {
  const [name, setName] = useState("");
  const [color, setColor] = useState(PROJECT_PALETTE[0]);
  const [selectedIcon, setSelectedIcon] = useState<IconData>(projectIcons[0]);
  const [{ fetching: isPending }, createArea] = useMutation<
    CreateAreaData,
    CreateAreaVars
  >(CreateAreaDocument);

  const handleSave = async () => {
    if (!name.trim()) return;
    const result = await createArea({
      color,
      name: name.trim(),
      icon: selectedIcon.id,
    });
    if (result.error || !result.data?.createArea) {
      toast(result.error?.message ?? "Could not create area.");
      return;
    }
    toast("Area created");
    router.back();
  };

  const PreviewIcon = selectedIcon.icon;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title="New area"
        onSave={handleSave}
        onCancel={() => router.back()}
        isSaving={isPending}
        disabled={!name.trim()}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(350)}>
          <Input
            placeholder="Name"
            value={name}
            onChangeText={setName}
            textClassName="text-body"
            weight="semibold"
          />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(70).duration(350)}
          className="mt-5"
        >
          <IconPicker
            selectedIcon={selectedIcon}
            onSelect={setSelectedIcon}
          />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(140).duration(350)}
          className="mt-5"
        >
          <ColorPicker color={color} onSelect={setColor} />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(210).duration(350)}
          className="mt-6 bg-surface border border-border rounded-card p-4 flex-row items-center gap-4"
        >
          <View
            className="w-14 h-14 rounded-card items-center justify-center"
            style={{ backgroundColor: withOpacity(color, 0.2) }}
          >
            <PreviewIcon size={28} color={color} />
          </View>
          <View className="flex-1">
            <Text weight="semibold" className="text-h2 text-text-primary">
              {name.trim() || "Area name"}
            </Text>
            <Text className="text-text-secondary text-body mt-0.5">
              No projects yet
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(280).duration(350)}>
          <Text className="text-text-secondary text-caption mt-4">
            Areas group projects and items, like Work or Home.
          </Text>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
