import { Pressable, View } from "react-native";
import { ACCENTS } from "@/data/colors";
import { AccentName, useTheme } from "@/context/ThemeContext";

export default function AccentColorSelector() {
  const { accent, setAccent, isDark } = useTheme();

  return (
    <View className="flex-row justify-between">
      {(Object.keys(ACCENTS) as AccentName[]).map((name) => {
        const color = isDark ? ACCENTS[name].dark : ACCENTS[name].light;
        const active = accent === name;
        return (
          <Pressable
            key={name}
            onPress={() => setAccent(name)}
            accessibilityLabel={`${name} accent`}
            className="w-10 h-10 items-center justify-center rounded-full"
            style={active ? { borderWidth: 2, borderColor: color } : undefined}
          >
            <View
              className="w-7 h-7 rounded-full"
              style={{ backgroundColor: color }}
            />
          </Pressable>
        );
      })}
    </View>
  );
}
