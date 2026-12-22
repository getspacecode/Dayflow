import React, { createContext, useContext, useEffect, useState } from "react";
import { Modal, Pressable } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";

const closers = new Set<() => void>();

export const closePopups = () => closers.forEach((close) => close());

const PopupContext = createContext<{ close: () => void }>({ close: () => {} });

export const usePopup = () => useContext(PopupContext);

export interface PopupButtonProps {
  icon: LucideIcon;
  children: React.ReactNode;
}

export default function PopupButton({
  icon: Icon,
  children,
}: PopupButtonProps) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const close = () => setOpen(false);
  const { isDark } = useTheme();
  const color = getColor("textPrimary", isDark);

  useEffect(() => {
    const closeThis = () => setOpen(false);
    closers.add(closeThis);
    return () => {
      closers.delete(closeThis);
    };
  }, []);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={8}
        className="w-11 h-11 items-center justify-center border border-border bg-surface active:opacity-60 rounded-pill"
      >
        <Icon size={20} color={color} />
      </Pressable>

      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={close}
      >
        <Pressable
          className="flex-1 bg-overlay-soft"
          onPress={close}
        >
          <Pressable
            className="absolute right-4 w-55"
            style={{ top: insets.top + 56 }}
            onPress={(e) => e.stopPropagation()}
          >
            <PopupContext.Provider value={{ close }}>
              <>{children}</>
            </PopupContext.Provider>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
