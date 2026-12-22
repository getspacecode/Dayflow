import React, { useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { Pencil, X } from "lucide-react-native";
import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";

export default function EditButton({
  children,
  title = "Edit",
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const { isDark } = useTheme();
  const color = getColor("textPrimary", isDark);
  const secondary = getColor("textSecondary", isDark);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={8}
        className="w-11 h-11 items-center justify-center border border-border bg-surface active:opacity-60 rounded-pill"
      >
        <Pencil size={20} color={color} />
      </Pressable>

      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          onPress={() => setOpen(false)}
          className="flex-1 bg-overlay items-center px-4"
          style={{ paddingTop: 96 }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full bg-surface rounded-card p-4 border border-border"
          >
            <View className="flex-row items-center justify-between mb-3">
              <Text weight="semibold" className="text-h2">
                {title}
              </Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={8}>
                <X size={20} color={secondary} />
              </Pressable>
            </View>
            <View className="gap-4">{children}</View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
