import { useArea } from "@/api/area";
import BackButton from "@/components/core/BackButton";
import ColorPicker from "@/components/ui/ColorPicker";
import EditButton from "@/components/ui/EditButton";
import Group from "@/components/ui/Group";
import IconPicker from "@/components/ui/IconPicker";
import Input from "@/components/ui/Input";
import MoreButton from "@/components/ui/MoreButton";
import { closePopups } from "@/components/ui/PopupButton";
import Text from "@/components/ui/Text";
import { withOpacity } from "@/data/colors";
import { projectIcons } from "@/data/icons";
import { router, useLocalSearchParams } from "expo-router";
import { TrashIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, useColorScheme, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Area() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useColorScheme();
  const {
    mutate: updateArea,
    error: updateError,
    isPending: updating,
  } = useArea.update(id);
  const { data, error } = useArea.one(id);
  const {
    mutate: deleteArea,
    error: deleteError,
    isPending: deleting,
  } = useArea.destroy(id);
  const [updateData, setUpdateData] = useState({
    name: data?.name,
    color: data?.color,
    icon: data?.icon,
  });
  useEffect(() => {
    if (data) {
      setUpdateData({ name: data.name, color: data.color, icon: data.icon });
    }
  }, [data]);
  const Icon = projectIcons.find((i) => i.id == data?.icon)?.icon;
  if (error) console.error(error);
  if (deleteError) console.error(deleteError);
  if (updateError) console.error(updateError);
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <BackButton />
        <View className="flex-row absolute top-0 right-6 gap-2">
          <EditButton>
            <Group>
              <Input
                value={updateData?.name}
                onChangeText={(e) => setUpdateData({ ...updateData, name: e })}
              />
              <ColorPicker
                color={updateData.color ?? "#ffffff"}
                onSelect={(v) => setUpdateData({ ...updateData, color: v })}
              />
              <IconPicker
                onSelect={(v) => setUpdateData({ ...updateData, icon: v.id })}
                selectedIcon={
                  projectIcons.find((i) => i.id == updateData.icon) ??
                  projectIcons[0]
                }
              />
              <View className="items-center">
                <Pressable
                  disabled={updating}
                  onPress={() =>
                    updateArea(updateData, { onSuccess: closePopups })
                  }
                  className="bg-accent active:bg-accent/70 rounded-md p-2 px-4"
                >
                  <Text weight="semibold" className="text-center">
                    Update
                  </Text>
                </Pressable>
              </View>
            </Group>
          </EditButton>
          <MoreButton>
            <Group>
              <Pressable
                onPress={() => {
                  deleteArea(undefined, {
                    onSuccess: () => {
                      router.back();
                      closePopups();
                    },
                  });
                }}
                disabled={deleting}
                className="rounded-sm bg-surface flex-row gap-2 items-center"
              >
                <TrashIcon
                  size={12}
                  color={theme == "dark" ? "#f87171" : "#ef4444"}
                />
                <Text className=" text-danger">Delete</Text>
              </Pressable>
              <Pressable>
                <Text>asd</Text>
              </Pressable>
            </Group>
          </MoreButton>
        </View>
        <View className="mt-16">
          <View className="flex-row gap-3 items-center">
            <View
              style={{
                backgroundColor: withOpacity(data?.color ?? "#ffffff", 0.2),
              }}
              className="self-start rounded-md p-2"
            >
              {Icon && <Icon color={data?.color} size={48} />}
            </View>
            <Text weight="bold" className="text-6xl">
              {data?.name}
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
