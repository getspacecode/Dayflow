import { View } from "react-native";
import { Image } from "expo-image";
import Text from "@/components/ui/Text";
import { ACCENTS, withOpacity } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";

export default function ProfilePictureGenerator({
  name,
  photoUrl,
  size = 64,
}: {
  name: string;
  photoUrl?: string | null;
  size?: number;
}) {
  const { accent, isDark } = useTheme();
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";
  const color = ACCENTS[accent][isDark ? "dark" : "light"];

  return (
    <View
      className="rounded-pill items-center justify-center overflow-hidden"
      style={{
        width: size,
        height: size,
        backgroundColor: withOpacity(color, 0.18),
      }}
    >
      {photoUrl ? (
        <Image
          source={{ uri: photoUrl }}
          style={{ width: size, height: size }}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <Text weight="semibold" className="text-h1 text-text-primary">
          {initials}
        </Text>
      )}
    </View>
  );
}
