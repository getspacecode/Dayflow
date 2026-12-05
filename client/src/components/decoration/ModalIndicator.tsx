import { View } from "react-native";

export default function ModalIndicator() {
  return (
    <View className="absolute left-1/2 -translate-x-1/2 top-3 items-center">
      <View className="h-1 w-12 bg-border rounded-full" />
    </View>
  );
}
