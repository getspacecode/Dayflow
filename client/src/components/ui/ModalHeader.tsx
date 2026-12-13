import { Pressable, View } from "react-native";
import ModalIndicator from "../decoration/ModalIndicator";
import Text from "./Text";

interface ModalHeaderProps {
  onSave?: () => void;
  onCancel?: () => void;
  title: string;
  isSaving?: boolean;
  disabled?: boolean;
}

export default function ModalHeader({
  onSave,
  onCancel,
  title,
  isSaving = false,
  disabled = false,
}: ModalHeaderProps) {
  return (
    <>
      <ModalIndicator />

      <View className="flex-row justify-between items-center px-4 pb-2 pt-6">
        <Pressable
          onPress={onCancel}
          hitSlop={10}
          className="active:opacity-60 flex-1 items-start"
        >
          <Text className="text-accent text-body">Cancel</Text>
        </Pressable>

        <View className="items-center">
          <Text weight="bold" className="text-h1 text-text-primary">
            {title}
          </Text>
        </View>

        <Pressable
          onPress={onSave}
          disabled={isSaving || disabled}
          hitSlop={10}
          className={`active:opacity-60 flex-1 items-end ${isSaving || disabled ? "opacity-50" : ""}`}
        >
          <Text weight="bold" className="text-accent text-body">
            Save
          </Text>
        </Pressable>
      </View>
    </>
  );
}
