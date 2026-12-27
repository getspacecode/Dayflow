import { Pressable } from "react-native";
import { router } from "expo-router";
import { History } from "lucide-react-native";
import { closePopups } from "@/components";
import Text from "@/components/ui/Text";
import { getColor } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";

export default function VcsItemMenuItem({
  entityId,
  type,
}: {
  entityId: string;
  type: string;
}) {
  const { isDark } = useTheme();
  return (
    <Pressable
      onPress={() => {
        closePopups();
        router.push({
          pathname: "/(tabs)/profile/version-control/item-menu",
          params: { id: entityId, type },
        } as any);
      }}
      className="flex-row gap-3 active:opacity-60"
    >
      <History size={20} color={getColor("textSecondary", isDark)} />
      <Text>Version history</Text>
    </Pressable>
  );
}
