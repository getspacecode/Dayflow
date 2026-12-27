import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "urql";
import { Layers, Trash2 } from "lucide-react-native";

import { closePopups, ErrorState, Group, Header, Text, toast } from "@/components";
import MarkdownNote from "@/components/notes/MarkdownNote";
import VcsItemMenuItem from "@/components/vcs/VcsItemMenuItem";
import {
  DeleteNoteDocument,
  Note,
  NoteMutationData,
  NoteMutationVars,
  NoteQuery,
  UpdateNoteDocument,
} from "@/api/note";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import { projectIcons } from "@/data/icons";
import { formatEditedLabel, toggleChecklistLine } from "@/utils/markdown";

export default function NoteDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark } = useTheme();
  const noteColor = getColor("note", isDark);
  const danger = getColor("danger", isDark);
  const [override, setOverride] = useState<{
    updatedAt: string | null | undefined;
    content: string;
  } | null>(null);

  const [{ data, error, fetching }, reexecute] = useQuery<{
    note: Note | null;
  }>({
    query: NoteQuery,
    variables: { id },
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const [{ fetching: deleting }, deleteNote] = useMutation<
    { deleteNote: boolean },
    { id: string }
  >(DeleteNoteDocument);
  const [, updateNote] = useMutation<NoteMutationData, NoteMutationVars>(
    UpdateNoteDocument,
  );

  const note = data?.note ?? null;
  const area = note?.area ?? null;
  const AreaIcon =
    projectIcons.find((icon) => icon.id === area?.icon)?.icon ?? Layers;

  const content =
    override && override.updatedAt === note?.updatedAt
      ? override.content
      : (note?.content ?? "");

  const handleToggleChecklist = async (lineIndex: number) => {
    if (!note) return;
    const next = toggleChecklistLine(content, lineIndex);
    if (next === content) return;
    setOverride({ updatedAt: note.updatedAt, content: next });
    const result = await updateNote({
      id: note.id,
      title: note.title,
      content: next,
      areaId: note.area?.id ?? null,
    });
    if (result.error) {
      setOverride({ updatedAt: note.updatedAt, content });
      toast("Could not update note");
    }
  };

  const openEdit = () => {
    if (!note) return;
    router.push({
      pathname: "/(modals)/add-note",
      params: { id: note.id },
    } as any);
  };

  const confirmDelete = () => {
    if (!note) return;
    Alert.alert("Delete note", "This note will be permanently deleted.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const result = await deleteNote({ id: note.id });
          if (result.error) {
            toast("Could not delete note");
            return;
          }
          closePopups();
          toast("Note deleted");
          router.back();
        },
      },
    ]);
  };


  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          edit={{ enabled: Boolean(note), fn: openEdit }}
          more={{
            enabled: Boolean(note),
            children: (
              <Group>
                {note ? <VcsItemMenuItem entityId={note.id} type="notes" /> : null}
                <Pressable
                  onPress={confirmDelete}
                  disabled={deleting}
                  className="flex-row gap-3 active:opacity-60"
                >
                  <Trash2 size={20} color={danger} />
                  <Text className="text-danger">
                    {deleting ? "Deleting..." : "Delete"}
                  </Text>
                </Pressable>
              </Group>
            ),
          }}
        />

        {fetching && !note ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={getColor("accent", isDark)} />
          </View>
        ) : error && !note ? (
          <ErrorState
            message="We couldn't load this note."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : !note ? (
          <View className="flex-1 items-center justify-center">
            <Text weight="semibold" className="text-h2 text-text-primary">
              Note not found
            </Text>
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 48 }}
            showsVerticalScrollIndicator={false}
            className="mt-5"
          >
            <Animated.View entering={FadeInDown.duration(300)}>
              <Text
                weight="bold"
                className="text-display text-text-primary"
              >
                {note.title}
              </Text>
              <View className="flex-row items-center justify-between mt-3">
                <View
                  className="rounded-chip px-3 py-1.5 flex-row items-center gap-1.5"
                  style={{
                    backgroundColor: withOpacity(area?.color ?? noteColor, 0.16),
                  }}
                >
                  <AreaIcon size={14} color={area?.color ?? noteColor} />
                  <Text
                    weight="medium"
                    className="text-caption"
                    style={{ color: area?.color ?? noteColor }}
                  >
                    {area?.name ?? "No area"}
                  </Text>
                </View>
                <Text className="text-caption text-text-secondary">
                  {formatEditedLabel(note.updatedAt)}
                </Text>
              </View>
            </Animated.View>

            <Animated.View
              entering={FadeInDown.delay(80).duration(300)}
              className="mt-6"
            >
              {content.trim() ? (
                <MarkdownNote
                  content={content}
                  onToggleChecklist={handleToggleChecklist}
                />
              ) : (
                <Text className="text-body text-text-secondary">
                  This note is empty. Tap edit to start writing.
                </Text>
              )}
            </Animated.View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
