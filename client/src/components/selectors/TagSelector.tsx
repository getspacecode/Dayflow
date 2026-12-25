import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  View,
  Platform,
} from "react-native";
import Text from "@/components/ui/Text";
import Input from "@/components/ui/Input";
import { Tag } from "@/api/tag";
import { Plus, X } from "lucide-react-native";
import { useState } from "react";
import { gql, useMutation, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import { toast } from "@/components/ui/Toast";

const TagsQuery = gql`
  query TagsList {
    tags {
      id
      name
    }
  }
`;

const CreateTagDocument = gql`
  mutation CreateTag($name: String!) {
    createTag(name: $name) {
      id
      name
    }
  }
`;

type TagsData = { tags: Tag[] };
type CreateTagData = { createTag: Tag };
type CreateTagVars = { name: string };

type Props = {
  onSelect: (ids: string[]) => void;
  defaultSelected?: string[];
};

function PopupAddTag({
  visible,
  onClose,
  onAdded,
}: {
  visible: boolean;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [tagName, setTagName] = useState("");
  const { isDark } = useTheme();
  const iconColor = getColor("textSecondary", isDark);
  const [{ fetching: isPending }, addTag] = useMutation<
    CreateTagData,
    CreateTagVars
  >(CreateTagDocument);

  const handleAdd = async () => {
    const name = tagName.trim();
    if (!name || isPending) return;

    const result = await addTag({ name });
    if (result.error || !result.data?.createTag) {
      toast(result.error?.message ?? "Could not create tag.");
      return;
    }
    setTagName("");
    onClose();
    onAdded();
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable
        onPress={onClose}
        className="flex-1 items-center justify-center bg-overlay px-4"
      >
        <Pressable onPress={(e) => e.stopPropagation()} className="w-full">
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            className="rounded-card bg-surface p-5 gap-4 border border-border"
          >
            <View className="flex-row items-center justify-between">
              <Text weight="semibold" className="text-h2">
                New tag
              </Text>
              <Pressable onPress={onClose} hitSlop={8}>
                <X size={20} color={iconColor} />
              </Pressable>
            </View>

            <Input
              placeholder="Tag name"
              value={tagName}
              onChangeText={setTagName}
            />

            <Pressable
              onPress={handleAdd}
              disabled={isPending || !tagName.trim()}
              className={`bg-accent h-12 rounded-card items-center justify-center ${
                isPending || !tagName.trim() ? "opacity-50" : "active:opacity-80"
              }`}
            >
              <Text weight="semibold" className="text-on-accent text-body">
                {isPending ? "Adding..." : "Create tag"}
              </Text>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function TagSelector({ onSelect, defaultSelected }: Props) {
  const [{ data, error, fetching }, reexecute] = useQuery<TagsData>({
    query: TagsQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);
  const tags = data?.tags;
  const [selected, setSelected] = useState<string[]>(() =>
    defaultSelected ? [...defaultSelected] : [],
  );
  const [popup, setPopup] = useState(false);
  const { isDark } = useTheme();
  const iconColor = getColor("textSecondary", isDark);

  const toggleTag = (id: string) => {
    const next = selected.includes(id)
      ? selected.filter((item) => item !== id)
      : [...selected, id];

    setSelected(next);
    onSelect(next);
  };

  if (fetching && !tags) return <ActivityIndicator />;
  if (error && !tags) {
    return (
      <Pressable
        onPress={() => reexecute({ requestPolicy: "network-only" })}
        className="active:opacity-60"
      >
        <Text className="text-danger text-caption">
          Failed to load tags. Tap to retry.
        </Text>
      </Pressable>
    );
  }
  if (!tags) return null;

  return (
    <>
      <View className="flex-row flex-wrap gap-2">
        {tags.map((tag) => {
          const isSelected = selected.includes(String(tag.id));
          return (
            <Pressable
              key={tag.id}
              onPress={() => toggleTag(String(tag.id))}
              className={`h-9 px-3 rounded-chip items-center justify-center border ${
                isSelected
                  ? "bg-accent/10 border-transparent"
                  : "bg-surface border-border"
              }`}
            >
              <Text weight="semibold" className="text-caption text-text-primary">
                #{tag.name}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => setPopup(true)}
          className="h-9 px-3 rounded-chip items-center flex-row gap-1.5 bg-surface border border-border active:opacity-60"
        >
          <Plus size={16} color={iconColor} />
          <Text weight="semibold" className="text-caption text-text-primary">
            Add tag
          </Text>
        </Pressable>
      </View>

      <PopupAddTag
        visible={popup}
        onClose={() => setPopup(false)}
        onAdded={() => reexecute({ requestPolicy: "network-only" })}
      />
    </>
  );
}
