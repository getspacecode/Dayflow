import React, { useState } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ModalHeader from "@/components/ui/ModalHeader";
import Input from "@/components/ui/Input";
import Group from "@/components/ui/Group";
import ColorPicker from "@/components/ui/ColorPicker";
import IconPicker from "@/components/ui/IconPicker";
import { projectIcons, IconData } from "@/data/icons";
import DateTimePicker from "@/components/ui/DateTimePicker";
import { Project } from "@/types/project";
export default function AddProject() {
  const [data, setData] = useState<Project>({
    title: "",
    desc: "",
    color: "",
    icon: projectIcons[0],
    startAt: new Date(),
    dueAt: new Date(),
    completedAt: null,
    areaId: null,
    status: "active",
  });
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader title="New project" onSave={() => {}} />

      <View className="p-4 gap-6">
        <View className="gap-3">
          <Input
            placeholder="Title"
            value={data.title}
            onChangeText={(v) => setData({ ...data, title: v })}
            textClassName="text-lg font-semibold"
          />
          <Input
            placeholder="Description (optional)"
            multiline
            value={data.desc}
            onChangeText={(v) => setData({ ...data, desc: v })}
          />
        </View>

        <Group>
          <ColorPicker
            color={data.color}
            onSelect={(v) => setData({ ...data, color: v })}
          />
          <IconPicker
            selectedIcon={data.icon}
            onSelect={(v) => setData({ ...data, icon: v })}
          />
          <DateTimePicker
            date={data.dueAt}
            onDateChange={(v) => setData({ ...data, dueAt: v })}
            label="Due date"
          />
        </Group>
      </View>
    </SafeAreaView>
  );
}
