import React from "react";
import { Modal, View, Pressable, TouchableWithoutFeedback } from "react-native";
import { X } from "lucide-react-native";
import Text from "./Text";
import { LucideIcon } from "lucide-react-native";

interface PopupProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}

export default function Popup({
  visible,
  onClose,
  title,
  icon: Icon,
  children,
  className,
}: PopupProps) {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      {/* Dimmed Background */}
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 bg-black/60 justify-center items-center px-4">
          {/* Prevent clicks inside the popup from closing it */}
          <TouchableWithoutFeedback>
            <View className="bg-bg w-full max-w-sm rounded-2xl p-5 border border-border shadow-xl">
              {/* Header */}
              <View className="flex-row justify-between items-center mb-4">
                <View className="flex-row items-center gap-2">
                  {Icon && <Icon size={20} color="#9CA3AF" />}
                  <Text weight="bold" className="text-xl text-text-primary">
                    {title}
                  </Text>
                </View>
                <Pressable
                  onPress={onClose}
                  className="p-2 bg-surface rounded-full active:opacity-60"
                >
                  <X size={18} color="#9CA3AF" />
                </Pressable>
              </View>

              {/* Content */}
              <View className={className}>{children}</View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
