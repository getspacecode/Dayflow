import { View } from "react-native";
import Text from "../ui/Text";

export default function ProfilePictureGenerator({ name }: { name: string }) {
  const firstTwoLetters = [name.charAt(0), name.charAt(1)];
  return (
    <View className="p-6 rounded-full bg-border justify-center self-start flex-row">
      {firstTwoLetters.map((l) => (
        <Text key={l} weight="bold" className="text-display">
          {l.toUpperCase()}
        </Text>
      ))}
    </View>
  );
}
