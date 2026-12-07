import React, { createContext, useContext, useEffect, useState } from "react"; // + useEffect
import { Modal, Pressable, useColorScheme, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// + Every mounted popup registers its close function here
const closers = new Set<() => void>();

/** + Closes every open popup. Can be called from anywhere. */
export const closePopups = () => closers.forEach((close) => close());

const PopupContext = createContext<{ close: () => void }>({ close: () => {} });

/** Call inside popup items to close the popup, e.g. after "Delete" is pressed. */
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
  const theme = useColorScheme();
  const color = theme == "dark" ? "#fff" : "#000";

  // + register this popup so closePopups() can close it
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
        className="p-2 border border-border bg-surface active:bg-border rounded-full"
      >
        <Icon size={22} color={color} />
      </Pressable>

      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={close}
      >
        {/* Tap outside to close */}
        <Pressable className="flex-1" onPress={close}>
          <View
            className={`items-end px-4 `}
            style={{ paddingTop: insets.top + 6 }}
          >
            {/* Stops taps inside the popup from reaching the backdrop */}
            <Pressable className="w-[240px]" onPress={() => {}}>
              <PopupContext.Provider value={{ close }}>
                {children}
              </PopupContext.Provider>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
