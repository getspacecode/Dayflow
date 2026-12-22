import { useState } from "react";
import { ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { gql, useMutation } from "urql";
import { useRouter } from "expo-router";

import ModalHeader from "@/components/ui/ModalHeader";
import Input from "@/components/ui/Input";
import Group from "@/components/ui/Group";
import ColorPicker from "@/components/selectors/ColorPicker";
import DateTimePicker from "@/components/selectors/DateTimePicker";
import AreaPicker from "@/components/selectors/AreaPicker";
import Text from "@/components/ui/Text";
import { PROJECT_PALETTE } from "@/data/colors";

const CreateProjectDocument = gql`
  mutation CreateProject(
    $title: String!
    $desc: String
    $color: String!
    $status: String
    $areaId: ID!
    $dueAt: String
  ) {
    createProject(
      title: $title
      desc: $desc
      color: $color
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
  status: string;
  areaId: string;
  dueAt: string | null;
};

export default function AddProject() {
  const [data, setData] = useState<{
    title: string;
    desc: string;
    color: string;
    dueAt: Date | null;
    areaId: string | null;
    status: string;
  }>({
    title: "",
    desc: "",
    color: PROJECT_PALETTE[0],
    dueAt: null,
    areaId: null,
    status: "active",
  });
  const router = useRouter();
  const [{ fetching: isPending, error }, createProject] = useMutation<
    CreateProjectData,
    CreateProjectVars
  >(CreateProjectDocument);
  if (error) console.error(error);

  const handleSave = async () => {
    if (!data.areaId || !data.title.trim()) return;
    const result = await createProject({
      title: data.title.trim(),
      desc: data.desc.trim() ? data.desc.trim() : null,
      color: data.color,
      status: data.status,
      areaId: data.areaId,
      dueAt: data.dueAt ? data.dueAt.toISOString() : null,
    });
    if (result.error) return;
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title="New project"
        onSave={handleSave}
        onCancel={() => router.back()}
        isSaving={isPending}
        disabled={!data.areaId || !data.title.trim()}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(350)}>
          <Input
            placeholder="Title"
            value={data.title}
            onChangeText={(title) => setData({ ...data, title })}
            textClassName="text-body"
            weight="semibold"
          />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(70).duration(350)}
          className="mt-5"
        >
          <ColorPicker
            color={data.color}
            onSelect={(color) => setData({ ...data, color })}
          />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(140).duration(350)}
          className="mt-5"
        >
          <Group>
            <AreaPicker
              onSelect={(areaId) => setData({ ...data, areaId })}
              emptyText="You need an area to create a project — create one first."
            />
            <DateTimePicker
              date={data.dueAt}
              onDateChange={(dueAt) => setData({ ...data, dueAt })}
              label="Deadline"
              noDateLabel="No deadline"
            />
          </Group>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(210).duration(350)}
          className="mt-5"
        >
          <Input
            placeholder="Add a short description"
            multiline
            value={data.desc}
            onChangeText={(desc) => setData({ ...data, desc })}
            textClassName="text-body"
            textAlignVertical="top"
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(280).duration(350)}>
          <Text className="text-text-secondary text-caption mt-4">
            Items you add to a project show up in its progress bar.
          </Text>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
