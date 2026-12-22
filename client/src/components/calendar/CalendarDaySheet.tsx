import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { Plus } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Text from "@/components/ui/Text";
import CalendarItemList from "@/components/calendar/CalendarItemList";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  CalendarItem,
  formatCalendarDaySheetTitle,
} from "@/utils/calendar";

export default function CalendarDaySheet({
  visible,
  date,
  items,
  summary,
  onClose,
  onAdd,
  onPressItem,
}: {
  visible: boolean;
  date: Date;
  items: CalendarItem[];
  summary: string;
  onClose: () => void;
  onAdd: () => void;
  onPressItem: (item: CalendarItem) => void;
}) {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const primary = getColor("textPrimary", isDark);
  const sheetHeight = Math.min(Dimensions.get("screen").height * 0.64, 620);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable onPress={onClose} className="flex-1 bg-overlay justify-end">
        <Pressable onPress={(event) => event.stopPropagation()} className="w-full">
          <View
            className="bg-surface w-full rounded-t-sheet px-4 pt-3"
            style={{ height: sheetHeight }}
          >
            <View className="items-center">
              <View className="h-1 w-10 bg-border rounded-pill" />
            </View>

            <View className="flex-row items-start justify-between mt-3">
              <View className="flex-1 pr-3">
                <Text weight="bold" className="text-h1 text-text-primary">
                  {formatCalendarDaySheetTitle(date)}
                </Text>
                <Text className="text-body text-text-secondary mt-1">
                  {summary}
                </Text>
              </View>
              <Pressable
                onPress={onAdd}
                className="w-12 h-12 rounded-pill border border-border items-center justify-center active:opacity-60"
              >
                <Plus size={22} color={primary} />
              </Pressable>
            </View>

            <ScrollView
              className="flex-1 mt-5"
              contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}
              showsVerticalScrollIndicator={false}
            >
              {items.length === 0 ? (
                <View className="items-center justify-center py-16">
                  <Text
                    weight="semibold"
                    className="text-h2 text-text-secondary"
                  >
                    Nothing scheduled
                  </Text>
                  <Text className="text-body text-text-secondary mt-1">
                    Tap + to add an event
                  </Text>
                </View>
              ) : (
                <CalendarItemList
                  items={items}
                  showDuration
                  onPressItem={onPressItem}
                />
              )}
            </ScrollView>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
