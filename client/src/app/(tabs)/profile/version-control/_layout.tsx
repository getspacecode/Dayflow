import { Stack } from "expo-router";

export const unstable_settings = {
  initialRouteName: "index",
};

export default function VersionControlLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="intro" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="changes" />
      <Stack.Screen name="history/index" />
      <Stack.Screen name="history/[commitId]" />
      <Stack.Screen name="diff" />
      <Stack.Screen name="branches/index" />
      <Stack.Screen name="branches/new" options={{ presentation: "modal" }} />
      <Stack.Screen name="branches/switch" />
      <Stack.Screen name="push" />
      <Stack.Screen name="push-item" />
      <Stack.Screen name="push-all" />
      <Stack.Screen name="pull" />
      <Stack.Screen name="merge" />
      <Stack.Screen name="conflicts" />
      <Stack.Screen name="conflict-edit" />
      <Stack.Screen name="merge-done" />
      <Stack.Screen name="item" />
      <Stack.Screen name="cloud" />
      <Stack.Screen name="discard" />
      <Stack.Screen name="item-menu" />
    </Stack>
  );
}
