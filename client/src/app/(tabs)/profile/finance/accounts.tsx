import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "urql";
import { ChevronRight, Plus } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { FinanceAllData, FinanceDataQuery } from "@/api/finance";
import { FinanceIcon, accountTypeIcon } from "@/components/finance/FinanceUI";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  accountTypeLabel,
  formatCurrency,
  totalBalance,
} from "@/utils/finance";

export default function Accounts() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const secondary = getColor("textSecondary", isDark);

  const [{ data, error, fetching }, reexecute] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const accounts = data?.financeAccounts ?? [];
  const total = totalBalance(accounts);

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Accounts" />
          <ErrorState
            message="We couldn't load your accounts."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (fetching && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Accounts"
          add={{
            enabled: true,
            fn: () => router.push("/(modals)/add-account" as any),
          }}
        />

        <View className="bg-surface border border-border rounded-card p-4 mt-4">
          <Text className="text-caption text-text-secondary">
            Total balance
          </Text>
          <Text weight="bold" className="text-display text-text-primary mt-1">
            {formatCurrency(total)}
          </Text>
          <Text className="text-caption text-text-secondary mt-1">
            {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
          </Text>
        </View>

        {accounts.length === 0 ? (
          <View className="items-center justify-center pt-24">
            <Text weight="semibold" className="text-h2 text-text-secondary">
              No accounts yet
            </Text>
            <Text className="text-body text-text-secondary mt-1 text-center">
              Add a card, savings account or cash wallet.
            </Text>
            <Pressable
              onPress={() => router.push("/(modals)/add-account" as any)}
              className="mt-4 px-4 h-10 rounded-chip bg-accent flex-row items-center gap-1.5 active:opacity-70"
            >
              <Plus size={17} color="#FFFFFF" />
              <Text weight="semibold" className="text-body text-white">
                Add account
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="mt-4 gap-3">
            {accounts.map((account) => (
              <Pressable
                key={account.id}
                onPress={() =>
                  router.push(
                    `/(tabs)/profile/finance/account/${account.id}` as any,
                  )
                }
                className="bg-surface border border-border rounded-card p-4 flex-row items-center gap-3 active:opacity-70"
              >
                <FinanceIcon
                  name={accountTypeIcon(account.type)}
                  color={account.color}
                />
                <View className="flex-1">
                  <Text
                    weight="semibold"
                    className="text-body text-text-primary"
                  >
                    {account.name}
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {accountTypeLabel(account.type)}
                    {account.includeInTotal ? "" : " · Excluded from total"}
                  </Text>
                </View>
                <View className="items-end flex-row items-center gap-2">
                  <Text
                    weight="semibold"
                    className="text-body text-text-primary"
                  >
                    {formatCurrency(account.balance)}
                  </Text>
                  <ChevronRight size={18} color={secondary} />
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
