import {
  NativeStackNavigationOptions,
  SplashScreen,
  Stack,
  useRouter,
  useSegments,
} from "expo-router";
import { View, ActivityIndicator } from "react-native";
import { useColorScheme } from "nativewind";
import "../../global.css";
import { lightTheme, darkTheme } from "../../theme";
import { getColor } from "@/data/colors";
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { useEffect } from "react";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Toaster } from "@/components/ui/Toast";
import { QueryProvider } from "@/providers/QueryProvider";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ThemeProvider } from "@/context/ThemeContext";

function RootNavigation() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const { colorScheme } = useColorScheme();

  const isDark = colorScheme === "dark";

  const isAuthenticated = !!user?.email_verified_at;

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (isAuthenticated && inAuthGroup) {
      router.replace("/(tabs)");
    } else if (!isAuthenticated && !inAuthGroup) {
      if (user) {
        router.replace({
          pathname: "/verify-email",
          params: { email: user.email },
        });
      } else {
        router.replace("/login");
      }
    }
  }, [user, isLoading, segments]);

  if (isLoading) {
    return (
      <View
        style={isDark ? darkTheme : lightTheme}
        className="flex-1 bg-bg justify-center items-center"
      >
        <ActivityIndicator size="large" color={getColor("accent", isDark)} />
      </View>
    );
  }
  const modals: {
    name: string;
    options?: Partial<NativeStackNavigationOptions>;
  }[] = [
    { name: "(modals)/add-task", options: { sheetAllowedDetents: [0.98] } },
    { name: "(modals)/add-event" },
    {
      name: "(modals)/add-project",
      options: { sheetAllowedDetents: [0.8] },
    },
    {
      name: "(modals)/add-area",
      options: { sheetAllowedDetents: [0.4] },
    },
  ];

  const modalOptions: NativeStackNavigationOptions = {
    presentation: "formSheet",
    headerShown: false,
    contentStyle: {
      backgroundColor: isDark ? "#0F0F12" : "#FAFAFA",
    },
    sheetCornerRadius: 24,
    sheetGrabberVisible: true,
    sheetAllowedDetents: [0.8],
    sheetInitialDetentIndex: 0,
    sheetResizeAnimationEnabled: true,
  };

  return (
    <QueryProvider>
      <View style={isDark ? darkTheme : lightTheme} className="flex-1">
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)" />

          {modals.map((m) => (
            <Stack.Screen
              key={m.name}
              name={m.name}
              options={{ ...modalOptions, ...m.options }}
            />
          ))}
        </Stack>
        <Toaster />
      </View>
    </QueryProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) return null;

  return (
    <ThemeProvider>
      <GestureHandlerRootView>
        <AuthProvider>
          <RootNavigation />
        </AuthProvider>
      </GestureHandlerRootView>
    </ThemeProvider>
  );
}
