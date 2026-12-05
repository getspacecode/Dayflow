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
import { areaApi } from "@/api/area";

export default function AddArea() {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#6366F1");
  const [selectedIcon, setSelectedIcon] = useState<IconData>(projectIcons[0]);

  const { create, isLoading } = areaApi.useCreate();

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Name required", "Please enter a name for the area.");
      return;
    }

    try {
      await create({
        name: name.trim(),
        color,
        icon: selectedIcon.id,
      });
      router.back();
    } catch (e: any) {
      Alert.alert("Failed to create area", e.message ?? String(e));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title="New area"
        onSave={handleSave}
        onCancel={() => router.back()}
        isSaving={isLoading}
      />

      <View className="p-4 gap-6">
        <View className="gap-3">
          <Input
            placeholder="Name (e.g. Work, Fitness)"
            value={name}
            onChangeText={setName}
            textClassName="text-lg font-semibold"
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
