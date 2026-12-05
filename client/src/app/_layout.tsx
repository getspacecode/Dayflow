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

  const isDark = colorScheme === "dark";

  const isAuthenticated = !!user?.email_verified_at;

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (isAuthenticated && inAuthGroup) {
      router.replace("/(tabs)");
    } else if (!isAuthenticated && !inAuthGroup) {
      router.replace("/login");
    }
  }, [user, isLoading, segments]);

  if (isLoading) {
    return (
      <View
        style={isDark ? darkTheme : lightTheme}
        className="flex-1 bg-bg justify-center items-center"
      >
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    );
  }

  return (
    <QueryProvider>
      <View style={isDark ? darkTheme : lightTheme} className="flex-1">
        <Stack screenOptions={{ headerShown: false }}>
          {/* KEEP ALL YOUR EXISTING STACK SCREENS HERE */}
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
