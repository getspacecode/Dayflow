import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme as useNativeWindScheme, vars } from "nativewind";
import { createContext, useContext, useEffect, useState } from "react";
import { View } from "react-native";
import { ACCENTS, cssVariables, hexToRgb } from "@/data/colors";

export type ThemeMode = "light" | "dark" | "system";
export type AccentName = keyof typeof ACCENTS;

const KEY = "theme-settings";

type ThemeContextType = {
  mode: ThemeMode;
  accent: AccentName;
  isDark: boolean;
  setMode: (m: ThemeMode) => void;
  setAccent: (a: AccentName) => void;
};

const ThemeContext = createContext<ThemeContextType>(null!);
export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { colorScheme, setColorScheme } = useNativeWindScheme();
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [accent, setAccentState] = useState<AccentName>("indigo");
  const [ready, setReady] = useState(false);

  // Load the saved choice once
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (saved.mode) {
          setModeState(saved.mode);
          setColorScheme(saved.mode);
        }
        if (saved.accent in ACCENTS) setAccentState(saved.accent);
      })
      .finally(() => setReady(true));
  }, [setColorScheme]);

  const save = (m: ThemeMode, a: AccentName) =>
    AsyncStorage.setItem(KEY, JSON.stringify({ mode: m, accent: a }));

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    setColorScheme(m);
    save(m, accent);
  };
  const setAccent = (a: AccentName) => {
    setAccentState(a);
    save(mode, a);
  };

  const isDark = colorScheme === "dark";
  const scheme = isDark ? "dark" : "light";

  // Your theme variables, with only the accent replaced
  const style = vars({
    ...cssVariables[scheme],
    "--color-accent": hexToRgb(ACCENTS[accent][scheme]),
  });

  if (!ready) return null; // avoids a flash of the wrong theme

  return (
    <ThemeContext.Provider value={{ mode, accent, isDark, setMode, setAccent }}>
      <View style={style} className="flex-1">
        {children}
      </View>
    </ThemeContext.Provider>
  );
}
