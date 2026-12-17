import React, { useState } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router } from "expo-router";
import { gql, useMutation } from "urql";

import ModalHeader from "@/components/ui/ModalHeader";
import Input from "@/components/common/Input";
import Group from "@/components/ui/Group";
import ColorPicker from "@/components/ui/ColorPicker";
import IconPicker from "@/components/ui/IconPicker";
import { projectIcons, IconData } from "@/data/icons";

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
  const [color, setColor] = useState("#6366F1");
  const [selectedIcon, setSelectedIcon] = useState<IconData>(projectIcons[0]);
  const [{ fetching: isPending, error }, createArea] = useMutation<
    CreateAreaData,
    CreateAreaVars
  >(CreateAreaDocument);
  if (error) console.error(error);

  const handleSave = async () => {
    const result = await createArea({
      color,
      name,
      icon: selectedIcon.id,
    });
    if (result.error) return;
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title="New area"
        onSave={handleSave}
        isSaving={isPending}
        onCancel={() => router.back()}
      />

      <View className="p-4 gap-6">
        <Animated.View entering={FadeInDown.duration(350)} className="gap-3">
          <Input
            placeholder="Name"
            value={name}
            onChangeText={setName}
            textClassName="text-body"
            weight="semibold"
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(350)}>
          <Group>
            <ColorPicker color={color} onSelect={setColor} />
            <IconPicker
              selectedIcon={selectedIcon}
              onSelect={setSelectedIcon}
            />
          </Group>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}
