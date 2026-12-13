import React, { useState } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { gql, useMutation } from "urql";

import ModalHeader from "@/components/ui/ModalHeader";
import Input from "@/components/common/Input";
import Group from "@/components/ui/Group";
import ColorPicker from "@/components/ui/ColorPicker";
import IconPicker from "@/components/ui/IconPicker";
import { projectIcons } from "@/data/icons";
import DateTimePicker from "@/components/ui/DateTimePicker";
import { Project } from "@/api/project";
import AreaPicker from "@/components/ui/AreaPicker";
import { useRouter } from "expo-router";

const CreateProjectDocument = gql`
  mutation CreateProject(
    $title: String!
    $desc: String
    $color: String!
    $icon: String!
    $status: String
    $areaId: ID!
    $dueAt: String
  ) {
    createProject(
      title: $title
      desc: $desc
      color: $color
      icon: $icon
      status: $status
      areaId: $areaId
      dueAt: $dueAt
    ) {
      id
    }
  }
`;

type CreateProjectData = { createProject: { id: string } };
type CreateProjectVars = {
  title: string;
  desc: string | null;
  color: string;
  icon: string;
  status: string;
  areaId: string;
  dueAt: string | null;
};

export default function AddProject() {
  const [data, setData] = useState<Project>({
    title: "",
    desc: undefined,
    color: "",
    icon: projectIcons[0],
    dueAt: new Date(),
    areaId: undefined,
    status: "active",
  });
  const router = useRouter();
  const [{ fetching: isPending, error }, createProject] = useMutation<
    CreateProjectData,
    CreateProjectVars
  >(CreateProjectDocument);
  if (error) console.error(error);

  const handleSave = () => {
    if (!data.areaId) return;
    createProject({
      title: data.title,
      desc: data.desc ?? null,
      color: data.color,
      icon: data.icon.id,
      status: data.status,
      areaId: data.areaId,
      dueAt: data.dueAt ? data.dueAt.toISOString() : null,
    });
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title="New project"
        onSave={handleSave}
        isSaving={isPending}
        disabled={!data.areaId}
      />

      <View className="p-4 gap-6">
        <Animated.View entering={FadeInDown.duration(350)} className="gap-3">
          <Input
            placeholder="Title"
            value={data.title}
            onChangeText={(v) => setData({ ...data, title: v })}
            textClassName="text-h2"
            weight="semibold"
          />
          <Input
            placeholder="Description (optional)"
            multiline
            value={data.desc}
            onChangeText={(v) => setData({ ...data, desc: v })}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(350)}>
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
              date={data.dueAt ?? new Date()}
              onDateChange={(v) => setData({ ...data, dueAt: v })}
              label="Due date"
            />
            <AreaPicker
              onSelect={(id) => setData({ ...data, areaId: id })}
              emptyText="You need an area to create a project — create one first."
            />
          </Group>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}
