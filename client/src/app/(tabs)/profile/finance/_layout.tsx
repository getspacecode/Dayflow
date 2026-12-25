import { Stack } from "expo-router";

export default function FinanceLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="transactions" />
      <Stack.Screen name="transaction/[id]" />
      <Stack.Screen name="budgets" />
      <Stack.Screen name="accounts" />
      <Stack.Screen name="account/[id]" />
      <Stack.Screen name="categories" />
      <Stack.Screen name="report" />
      <Stack.Screen name="bills" />
    </Stack>
  );
}
