import BackButton from "@/components/core/BackButton";
import Text from "@/components/ui/Text";
import { router } from "expo-router";
import { ChevronRight, Folder, Plus } from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFetch } from "@/data/api";
import { useArea } from "@/api/area";
import { projectIcons } from "@/data/icons";
import { withOpacity } from "@/data/colors";

function Area({
  name,
  color,
  icon,
  id,
}: {
  name: string;
  color: string;
  icon: string;
  id: number;
}) {
  const iconData = projectIcons.find((i) => i.id === icon);
  const Icon = iconData?.icon ?? Folder;

  return (
    <Pressable
      onPress={() => router.push(`/(tabs)/profile/areas/${id}`)}
      className="p-4 active:bg-border border rounded-md flex-row justify-between border-border bg-surface"
    >
      <View className="flex-row items-center gap-5">
        <View
          style={{ backgroundColor: withOpacity(color, 0.2) }}
          className="p-2 rounded-md"
        >
          <Icon size={40} color={color} />
        </View>
        <Text weight="bold" className="self-start text-xl">
          {name}
        </Text>
      </View>
      <View className="items-center justify-center">
        <ChevronRight size={20} color={"#6b7280"} />
      </View>
    </Pressable>
  );
}
export default function Areas() {
  const theme = useColorScheme();
  const { data: areas } = useArea.all();
  console.log("AREAS RAW:", JSON.stringify(areas, null, 2));
  console.log("AREAS TYPE:", typeof areas, "IS ARRAY:", Array.isArray(areas));
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="p-4 flex-1">
        <BackButton />

        <Pressable
          onPress={() => router.push("/(modals)/add-area")}
          className="absolute top-0 right-6 border p-2 border-border bg-surface rounded-full active:opacity-60"
        >
          <Plus color={theme === "dark" ? "#fff" : "#000"} size={20} />
        </Pressable>

        <View className="mt-12">
          <Text weight="bold" className="text-3xl">
            Areas
          </Text>
        </View>
        <View className="gap-3 mt-6">
          {areas?.map((a) => (
            <Area
              name={a.name}
              color={a.color}
              icon={a.icon}
              id={a.id ?? 0}
              key={a.id}
            />
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}
