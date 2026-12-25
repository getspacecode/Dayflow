import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery } from "urql";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ChevronRight, Hash, Trash2 } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { toast } from "@/components/ui/Toast";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import {
  CreateTagDocument,
  DeleteTagDocument,
  Tag,
  TagsQuery,
  UpdateTagDocument,
} from "@/api/tag";

type ModalState = { mode: "create" } | { mode: "edit"; tag: Tag } | null;

function TagFormModal({
  initialName,
  isSaving,
  onClose,
  onSubmit,
  onDelete,
}: {
  initialName: string;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (name: string) => Promise<string | null>;
  onDelete?: () => void;
}) {
  const { isDark } = useTheme();
  const danger = getColor("danger", isDark);
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed || isSaving || submitting) return;
    setError(null);
    setSubmitting(true);
    const message = await onSubmit(trimmed);
    if (message) {
      setError(message);
      setSubmitting(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        className="flex-1 items-center justify-center bg-overlay px-4"
        onPress={onClose}
      >
        <Pressable className="w-full" onPress={(e) => e.stopPropagation()}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            className="rounded-card bg-surface p-5 border border-border gap-4"
          >
            <View className="flex-row items-center justify-between">
              <Text weight="semibold" className="text-h2 text-text-primary">
                {initialName ? "Rename tag" : "New tag"}
              </Text>
              {onDelete ? (
                <Pressable
                  onPress={onDelete}
                  hitSlop={8}
                  className="p-1 active:opacity-60"
                >
                  <Trash2 size={20} color={danger} />
                </Pressable>
              ) : null}
            </View>

            <Input
              placeholder="Tag name"
              value={name}
              onChangeText={setName}
              autoFocus
              maxLength={20}
            />

            {error ? (
              <Text className="text-danger text-caption">{error}</Text>
            ) : null}

            <View className="flex-row justify-between gap-3">
              <Pressable
                onPress={onClose}
                className="flex-1 h-12 rounded-card bg-surface border border-border items-center justify-center active:opacity-60"
              >
                <Text weight="semibold" className="text-text-primary text-body">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSubmit}
                disabled={!name.trim() || isSaving || submitting}
                className={`flex-1 h-12 rounded-card bg-accent items-center justify-center ${
                  !name.trim() || isSaving || submitting
                    ? "opacity-50"
                    : "active:opacity-80"
                }`}
              >
                <Text weight="semibold" className="text-on-accent text-body">
                  {submitting || isSaving
                    ? "Saving..."
                    : initialName
                      ? "Save"
                      : "Create"}
                </Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function Tags() {
  const [modal, setModal] = useState<ModalState>(null);
  const { isDark } = useTheme();
  const [{ data, fetching, error }, reexecute] = useQuery<{ tags: Tag[] }>({
    query: TagsQuery,
    requestPolicy: "network-only",
  });
  const [{ fetching: saving }, createTag] = useMutation(CreateTagDocument);
  const [, updateTag] = useMutation(UpdateTagDocument);
  const [, deleteTag] = useMutation(DeleteTagDocument);
  useFocusRefresh(reexecute);

  const hashtagColor = getColor("textSecondary", isDark);
  const tags = data?.tags ?? [];

  const handleSubmit = async (name: string): Promise<string | null> => {
    const result =
      modal?.mode === "edit" && modal.tag.id
        ? await updateTag({ id: modal.tag.id, name })
        : await createTag({ name });

    if (result.error) {
      return result.error.message;
    }

    toast(modal?.mode === "edit" ? "Tag updated" : "Tag created");
    setModal(null);
    reexecute({ requestPolicy: "network-only" });
    return null;
  };

  const confirmDelete = (tag: Tag) => {
    if (!tag.id) return;
    Alert.alert(
      `Delete #${tag.name}?`,
      "This tag will be removed from all tasks.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const result = await deleteTag({ id: tag.id });
            if (result.error) {
              toast("Could not delete tag");
              return;
            }
            toast("Tag deleted");
            setModal(null);
            reexecute({ requestPolicy: "network-only" });
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          title="Tags"
          add={{ enabled: true, fn: () => setModal({ mode: "create" }) }}
        />

        {fetching && !data ? (
          <ActivityIndicator className="mt-10" />
        ) : error && !data ? (
          <ErrorState
            message="We couldn't load your tags."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : (
          <ScrollView
            className="mt-6"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 32 }}
          >
            <Animated.View
              entering={FadeInDown.delay(60).duration(400)}
              className="bg-surface border border-border rounded-card overflow-hidden"
            >
              {tags.map((tag, idx) => (
                <View key={tag.id ?? idx}>
                  <Pressable
                    onPress={() =>
                      setModal(
                        tag.id ? { mode: "edit", tag } : { mode: "create" },
                      )
                    }
                    className="flex-row justify-between items-center px-4 py-4 active:opacity-60"
                  >
                    <View className="flex-row items-center gap-4">
                      <Hash size={20} color={hashtagColor} />
                      <Text className="text-body text-text-primary">
                        {tag.name}
                      </Text>
                    </View>
                    <View className="flex-row gap-2 items-center">
                      <Text className="text-text-secondary text-caption">
                        {tag.taskCount ?? 0}{" "}
                        {(tag.taskCount ?? 0) === 1 ? "item" : "items"}
                      </Text>
                      <ChevronRight size={20} color={hashtagColor} />
                    </View>
                  </Pressable>
                  {idx !== tags.length - 1 && (
                    <View className="h-px bg-border ml-12" />
                  )}
                </View>
              ))}
              {tags.length === 0 && (
                <Text className="text-text-secondary text-body text-center py-8">
                  No tags yet.
                </Text>
              )}
            </Animated.View>
          </ScrollView>
        )}
      </View>

      {modal ? (
        <TagFormModal
          key={modal.mode === "edit" ? modal.tag.id : "new"}
          initialName={modal.mode === "edit" ? modal.tag.name : ""}
          isSaving={saving}
          onClose={() => setModal(null)}
          onSubmit={handleSubmit}
          onDelete={
            modal.mode === "edit" ? () => confirmDelete(modal.tag) : undefined
          }
        />
      ) : null}
    </SafeAreaView>
  );
}
