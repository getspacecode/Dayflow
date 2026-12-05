import { SplashScreen, Stack, useRouter, useSegments } from "expo-router";
import { View, ActivityIndicator } from "react-native";
import { useColorScheme } from "nativewind";
import "../../global.css";
import { lightTheme, darkTheme } from "../../theme";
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

function RootNavigation() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme == "dark" ? true : false;
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";
    const isVerifyEmailScreen = segments[1] === "verify-email";

    const isAuthenticated = !!user && user.emailVerified;

    if (!isAuthenticated) {
      if (!inAuthGroup || (!isVerifyEmailScreen && user)) {
        router.replace("/login");
      }
    } else {
      if (inAuthGroup) {
        router.replace("/(tabs)");
      }
    }
  }, [user, segments, isLoading]);

  if (isLoading) {
    return (
      <View
        style={colorScheme === "dark" ? darkTheme : lightTheme}
        className="flex-1 bg-bg justify-center items-center"
      >
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    );
  }

  return (
    <QueryProvider>
      <View
        style={colorScheme === "dark" ? darkTheme : lightTheme}
        className="flex-1"
      >
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen
            name="(modals)/add-task"
            options={{
              presentation: "formSheet",
              headerShown: false,
              contentStyle: {
                backgroundColor: isDark ? "#0F0F12" : "#FAFAFA",
              },
              sheetCornerRadius: 28,
              sheetGrabberVisible: true,
              sheetAllowedDetents: [0.8],
              sheetInitialDetentIndex: 0,
              sheetResizeAnimationEnabled: true,
            }}
          />
          <Stack.Screen
            name="(modals)/add-event"
            options={{
              presentation: "formSheet",
              headerShown: false,
              contentStyle: {
                backgroundColor: isDark ? "#0F0F12" : "#FAFAFA",
              },
              sheetCornerRadius: 28,
              sheetGrabberVisible: true,
              sheetAllowedDetents: [0.8],
              sheetInitialDetentIndex: 0,
              sheetResizeAnimationEnabled: true,
            }}
          />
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
    <AuthProvider>
      <RootNavigation />
    </AuthProvider>
  );
}
