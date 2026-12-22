import React from "react";
import { Modal, View, Pressable } from "react-native";
import { LucideIcon, X } from "lucide-react-native";
import Text from "@/components/ui/Text";

interface PopupProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
  actionLabel?: string;
  onAction?: () => void;
  showClose?: boolean;
}

export default function Popup({
  visible,
  onClose,
  title,
  icon: Icon,
  children,
  className,
  actionLabel,
  onAction,
  showClose = true,
}: PopupProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        className="flex-1 bg-overlay justify-end"
      >
        <Pressable onPress={(e) => e.stopPropagation()} className="w-full">
          <View className="bg-surface w-full rounded-t-sheet px-4 pt-3 pb-8">
            <View className="items-center mb-4">
              <View className="h-1 w-10 bg-border rounded-pill" />
            </View>

            <View className="flex-row justify-between items-center mb-4">
              <View className="flex-row items-center gap-2">
                {Icon && <Icon size={20} color="#9CA3AF" />}
                <Text weight="semibold" className="text-h2 text-text-primary">
                  {title}
                </Text>
              </View>
              {actionLabel ? (
                <Pressable
                  onPress={onAction ?? onClose}
                  hitSlop={8}
                  className="active:opacity-60"
                >
                  <Text weight="semibold" className="text-accent text-body">
                    {actionLabel}
                  </Text>
                </Pressable>
              ) : showClose ? (
                <Pressable
                  onPress={onClose}
                  hitSlop={8}
                  className="p-1 active:opacity-60"
                >
                  <X size={20} color="#9CA3AF" />
                </Pressable>
              ) : null}
            </View>

            <View className={className}>{children}</View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
