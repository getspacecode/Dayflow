import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  View,
  Platform,
} from "react-native";
import Text from "./Text";
import Input from "./Input";
import { useTags } from "@/api/tag";
import { Plus, X } from "lucide-react-native";
import { useState } from "react";
import { withOpacity } from "@/data/colors";

type Props = {
  onSelect: (ids: string[]) => void;
};

function PopupAddTag({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [tagName, setTagName] = useState("");
  const { mutateAsync: addTag, isPending } = useTags.useStore();

  const handleAdd = async () => {
    const name = tagName.trim();
    if (!name || isPending) return;

    try {
      await addTag({ name });
      setTagName("");
      onClose();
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
                <X size={18} color="#fff" />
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
  const { data, error, isLoading } = useTags.useAll();
  const [selected, setSelected] = useState<string[]>([]);
  const [popup, setPopup] = useState(false);

  const toggleTag = (id: string) => {
    const next = selected.includes(id)
      ? selected.filter((item) => item !== id)
      : [...selected, id];

    setSelected(next);
    onSelect(next);
  };

  if (isLoading) return <ActivityIndicator />;

  if (error) {
    console.log("Tags error:", error);
    return <Text>Failed to load tags</Text>;
  }

  if (!data) return null;

  return (
    <>
      <View className="flex-row flex-wrap gap-2">
        {data.map((tag) => {
          const isSelected = selected.includes(String(tag.id));
          return (
            <Pressable
              key={tag.id}
              onPress={() => toggleTag(String(tag.id))}
              className={` p-2 rounded-md ${
                isSelected ? "bg-accent/[0.2]" : "bg-surface"
              }`}
            >
              <Text>#{tag.name}</Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => setPopup(true)}
          className="bg-surface border border-border active:bg-border gap-1 items-center flex-row p-2 rounded-md"
        >
          <Plus size={12} color="#fff" />
          <Text>Add tag</Text>
        </Pressable>
      </View>

      <PopupAddTag visible={popup} onClose={() => setPopup(false)} />
    </>
  );
}
