import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  useColorScheme,
  View,
  Platform,
} from "react-native";
import Text from "./Text";
import Input from "./Input";
import { Tag } from "@/api/tag";
import { Plus, X } from "lucide-react-native";
import { useState } from "react";
import { gql, useMutation, useQuery } from "urql";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { getColor } from "@/data/colors";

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
  const colorScheme = useColorScheme();
  const iconColor = getColor("textPrimary", colorScheme === "dark");
  const [{ fetching: isPending }, addTag] = useMutation<
    CreateTagData,
    CreateTagVars
  >(CreateTagDocument);

  const handleAdd = async () => {
    const name = tagName.trim();
    if (!name || isPending) return;

    try {
      const result = await addTag({ name });
      if (result.error) throw result.error;
      setTagName("");
      onClose();
      onAdded();
    } catch (error) {
      console.log("Failed to add tag:", error);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable
        onPress={onClose}
        className="flex-1 items-center justify-center bg-black/50"
      >
        <Pressable onPress={(e) => e.stopPropagation()} className="w-4/5">
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            className="rounded-xl bg-surface p-6 gap-4"
          >
            <View className="flex-row items-center justify-between">
              <Text>Add tag</Text>
              <Pressable onPress={onClose}>
                <X size={18} color={iconColor} />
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
              className="bg-accent p-3 rounded-md items-center"
            >
              <Text>{isPending ? "Adding..." : "Add tag"}</Text>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function TagSelector({ onSelect }: Props) {
  const [{ data, error, fetching }, reexecute] = useQuery<TagsData>({
    query: TagsQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);
  const tags = data?.tags;
  const [selected, setSelected] = useState<string[]>([]);
  const [popup, setPopup] = useState(false);
  const colorScheme = useColorScheme();
  const iconColor = getColor("textPrimary", colorScheme === "dark");

  const toggleTag = (id: string) => {
    const next = selected.includes(id)
      ? selected.filter((item) => item !== id)
      : [...selected, id];

    setSelected(next);
    onSelect(next);
  };

  if (fetching && !tags) return <ActivityIndicator />;

  if (error) {
    console.log("Tags error:", error);
    return <Text>Failed to load tags</Text>;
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
              className={` p-2 rounded-md border ${
                isSelected
                  ? "bg-accent/[0.2] border-accent/30"
                  : "bg-surface border-border"
              }`}
            >
              <Text className={isSelected ? "text-accent" : "text-text-primary"}>
                #{tag.name}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => setPopup(true)}
          className="bg-surface border border-border active:bg-border gap-1 items-center flex-row p-2 rounded-md"
        >
          <Plus size={12} color={iconColor} />
          <Text>Add tag</Text>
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
