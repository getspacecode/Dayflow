import { useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useMutation, useQuery } from "urql";
import { router, useLocalSearchParams } from "expo-router";

import ModalHeader from "@/components/ui/ModalHeader";
import Input from "@/components/ui/Input";
import Group from "@/components/ui/Group";
import ColorPicker from "@/components/selectors/ColorPicker";
import DateTimePicker from "@/components/selectors/DateTimePicker";
import AreaPicker from "@/components/selectors/AreaPicker";
import Chips from "@/components/ui/Chips";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { toast } from "@/components/ui/Toast";
import { PROJECT_PALETTE } from "@/data/colors";
import {
  CreateProjectDocument,
  Project,
  ProjectMutationVars,
  ProjectQuery,
  UpdateProjectDocument,
} from "@/api/project";

const STATUS_OPTIONS = [
  { id: "active", label: "Active" },
  { id: "paused", label: "Paused" },
  { id: "completed", label: "Completed" },
];

function parseDueAt(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function ProjectFormScreen({ project }: { project?: Project }) {
  const isEditing = Boolean(project?.id);
  const [data, setData] = useState<{
    title: string;
    desc: string;
    color: string;
    dueAt: Date | null;
    areaId: string | null;
    status: string;
  }>(() => ({
    title: project?.title ?? "",
    desc: project?.desc ?? "",
    color: project?.color ?? PROJECT_PALETTE[0],
    dueAt: parseDueAt(project?.dueAt),
    areaId: project?.areaId ?? project?.area?.id ?? null,
    status: project?.status ?? "active",
  }));
  const [localError, setLocalError] = useState<string | null>(null);

  const [{ fetching: creating, error: createError }, createProject] =
    useMutation(CreateProjectDocument);
  const [{ fetching: updating, error: updateError }, updateProject] =
    useMutation(UpdateProjectDocument);

  const handleSave = async () => {
    if (!data.areaId || !data.title.trim() || creating || updating) return;
    setLocalError(null);
    const variables: ProjectMutationVars = {
      title: data.title.trim(),
      desc: data.desc.trim() ? data.desc.trim() : null,
      color: data.color,
      status: data.status,
      areaId: data.areaId,
      dueAt: data.dueAt ? data.dueAt.toISOString() : null,
    };

    const result =
      isEditing && project?.id
        ? await updateProject({ ...variables, id: project.id })
        : await createProject(variables);

    if (result.error) {
      setLocalError(result.error.message);
      return;
    }

    toast(isEditing ? "Project updated" : "Project created");
    router.back();
  };

  const error = localError ?? (createError ?? updateError)?.message;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title={isEditing ? "Edit project" : "New project"}
        onSave={handleSave}
        onCancel={() => router.back()}
        isSaving={creating || updating}
        disabled={!data.areaId || !data.title.trim()}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <Text className="text-danger text-caption mb-3">{error}</Text>
        ) : null}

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
          entering={FadeInDown.delay(110).duration(350)}
          className="mt-5 gap-2"
        >
          <Text weight="semibold" className="text-caption text-text-secondary">
            Status
          </Text>
          <Chips
            data={STATUS_OPTIONS}
            selectedId={data.status}
            onSelect={(status) => setData({ ...data, status })}
            scrollable={false}
          />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(140).duration(350)}
          className="mt-5"
        >
          <Group>
            <AreaPicker
              defaultValue={data.areaId}
              autoSelectFirst={!isEditing}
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

export default function AddProject() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [{ data, fetching, error }, reexecute] = useQuery<{ project: Project | null }>({
    query: ProjectQuery,
    variables: { id },
    pause: !id,
    requestPolicy: "network-only",
  });

  if (!id) {
    return <ProjectFormScreen key="new" />;
  }

  if (fetching && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader title="Edit project" onCancel={() => router.back()} />
        <ErrorState
          message="We couldn't load this project."
          onRetry={() => reexecute({ requestPolicy: "network-only" })}
        />
      </SafeAreaView>
    );
  }

  const project = data?.project;
  if (!project) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader title="Edit project" onCancel={() => router.back()} />
        <View className="flex-1 items-center justify-center px-4">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Project not found
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return <ProjectFormScreen key={project.id} project={project} />;
}
