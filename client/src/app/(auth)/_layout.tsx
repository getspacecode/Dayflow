import { Stack } from "expo-router";

export default function AuthLayout() {
  const screens = [
    { name: "login" },
    { name: "registration" },
    { name: "forgot-password" },
    { name: "verify-email" },
  ];
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {screens.map((screen) => (
        <Stack.Screen key={screen.name} name={screen.name} />
      ))}
    </Stack>
  );
}
