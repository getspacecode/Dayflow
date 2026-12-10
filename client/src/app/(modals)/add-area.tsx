import React, { useState } from "react";
import { View, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

import ModalHeader from "@/components/ui/ModalHeader";
import Input from "@/components/ui/Input";
import Group from "@/components/ui/Group";
import ColorPicker from "@/components/ui/ColorPicker";
import IconPicker from "@/components/ui/IconPicker";
import { projectIcons, IconData } from "@/data/icons";
import { useArea } from "@/api/area";

export default function AddArea() {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#6366F1");
  const [selectedIcon, setSelectedIcon] = useState<IconData>(projectIcons[0]);
  const { mutate: createArea, error, isPending } = useArea.useStore();
  if (error) console.error(error);
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title="New area"
        onSave={() => {
          createArea({ color, name, icon: selectedIcon.id });
          router.back();
        }}
        isSaving={isPending}
        onCancel={() => router.back()}
      />

      <View className="p-4 gap-6">
        <View className="gap-3">
          <Input
            placeholder="Name (e.g. Work, Fitness)"
            value={name}
            onChangeText={setName}
            textClassName="text-h2"
            weight="semibold"
          />
        </View>

        <Group>
          <ColorPicker color={color} onSelect={setColor} />
          <IconPicker selectedIcon={selectedIcon} onSelect={setSelectedIcon} />
        </Group>
      </View>
    </SafeAreaView>
  );
}
