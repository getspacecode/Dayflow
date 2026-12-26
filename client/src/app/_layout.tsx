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
import { getColor } from "@/data/colors";
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { useCallback, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Toaster } from "@/components/ui/Toast";
import { Provider } from "urql";
import { client } from "@/data/graphql";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ThemeProvider } from "@/context/ThemeContext";
import AnimatedSplash from "@/components/AnimatedSplash";

function RootNavigation() {
  const { user, isGuest, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const { colorScheme } = useColorScheme();

  const isDark = colorScheme === "dark";

  const isAuthenticated = !isGuest && !!user?.email_verified_at;
  const needsVerification = !!user && !isGuest && !user.email_verified_at;

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (isAuthenticated && inAuthGroup) {
      router.replace("/(tabs)");
    } else if (needsVerification && !inAuthGroup) {
      router.replace({
        pathname: "/verify-email",
        params: { email: user?.email ?? "" },
      });
    }
  }, [user, isLoading, segments, isAuthenticated, needsVerification, router]);

  if (isLoading) {
    return (
      <View className="flex-1 bg-bg justify-center items-center">
        <ActivityIndicator size="large" color={getColor("accent", isDark)} />
      </View>
    );
  }
  const modals: {
    name: string;
    options?: Partial<NativeStackNavigationOptions>;
  }[] = [
    { name: "(modals)/add-task", options: { sheetAllowedDetents: [1] } },
    { name: "(modals)/add-event" },
    { name: "(modals)/add-note", options: { sheetAllowedDetents: [1] } },
    {
      name: "(modals)/add-project",
      options: { sheetAllowedDetents: [0.8] },
    },
    {
      name: "(modals)/add-area",
      options: { sheetAllowedDetents: [0.7] },
    },
    {
      name: "(modals)/add-reminder",
      options: {
        sheetAllowedDetents: [1],
        sheetExpandsWhenScrolledToEdge: false,
        gestureEnabled: false,
      },
    },
    {
      name: "(modals)/add-habit",
      options: {
        sheetAllowedDetents: [0.9],
      },
    },
    {
      name: "(modals)/add-goal",
      options: {
        sheetAllowedDetents: [0.9],
      },
    },
    { name: "(modals)/search", options: { sheetAllowedDetents: [1] } },
    { name: "(modals)/filters", options: { sheetAllowedDetents: [0.92] } },
    { name: "(modals)/notifications", options: { sheetAllowedDetents: [1] } },
    {
      name: "(modals)/quick-capture",
      options: {
        sheetAllowedDetents: [0.96],
        sheetExpandsWhenScrolledToEdge: false,
      },
    },
    {
      name: "(modals)/delete-account",
      options: { sheetAllowedDetents: [0.86] },
    },
    {
      name: "(modals)/edit-profile",
      options: { sheetAllowedDetents: [0.92] },
    },
    { name: "(modals)/add-transaction", options: { sheetAllowedDetents: [1] } },
    {
      name: "(modals)/add-account",
      options: { sheetAllowedDetents: [0.92] },
    },
    {
      name: "(modals)/add-budget",
      options: { sheetAllowedDetents: [0.92] },
    },
    {
      name: "(modals)/add-bill",
      options: { sheetAllowedDetents: [0.92] },
    },
    {
      name: "(modals)/add-category",
      options: { sheetAllowedDetents: [0.9] },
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
    <View className="flex-1">
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="event/[id]" />
        <Stack.Screen name="reminder/[id]" />
        <Stack.Screen name="task/[id]" />
        <Stack.Screen name="+not-found" />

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
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [showSplash, setShowSplash] = useState(true);
  const hideSplash = useCallback(() => setShowSplash(false), []);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) return null;

  return (
    <Provider value={client}>
      <ThemeProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <AuthProvider>
            <RootNavigation />
          </AuthProvider>
          {showSplash && <AnimatedSplash onFinish={hideSplash} />}
        </GestureHandlerRootView>
      </ThemeProvider>
    </Provider>
  );
}
