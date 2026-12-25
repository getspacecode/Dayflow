import { useMemo } from "react";
import {
  ActivityIndicator,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "urql";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { FinanceAllData, FinanceDataQuery } from "@/api/finance";
import {
  FinanceIcon,
  FinanceTransactionRow,
  accountTypeIcon,
} from "@/components/finance/FinanceUI";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  accountMonthTotals,
  accountTransactions,
  accountTypeLabel,
  formatCurrency,
  roundMoney,
  startOfMonth,
} from "@/utils/finance";

export default function AccountDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const success = getColor("success", isDark);
  const danger = getColor("danger", isDark);

  const [{ data, error, fetching }, reexecute] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const accounts = useMemo(() => data?.financeAccounts ?? [], [data]);
  const transactions = useMemo(
    () => data?.financeTransactions ?? [],
    [data],
  );
  const account = accounts.find((item) => item.id === id);

  const month = useMemo(() => startOfMonth(new Date()), []);
  const monthTotals = useMemo(
    () => (account ? accountMonthTotals(account.id, transactions, month) : null),
    [account, transactions, month],
  );
  const list = useMemo(
    () => (account ? accountTransactions(transactions, account.id) : []),
    [account, transactions],
  );

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Account" />
          <ErrorState
            message="We couldn't load your account."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (fetching && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator color={accent} />
      </SafeAreaView>
    );
  }

  if (!account) {
    return (
      <SafeAreaView className="flex-1 bg-bg px-4">
        <Header title="Account" />
        <View className="flex-1 items-center justify-center">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Account not found
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const net = roundMoney((monthTotals?.incoming ?? 0) - (monthTotals?.outgoing ?? 0));

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <Header
          title={account.name}
          edit={{
            enabled: true,
            fn: () => router.push(`/(modals)/add-account?id=${account.id}` as any),
          }}
          add={{
            enabled: true,
            fn: () =>
              router.push(
                `/(modals)/add-transaction?type=expense&accountId=${account.id}` as any,
              ),
          }}
        />

        <View className="bg-surface border border-border rounded-card p-4 mt-4">
          <View className="flex-row items-center gap-3">
            <FinanceIcon
              name={accountTypeIcon(account.type)}
              color={account.color}
              containerSize={48}
              size={24}
            />
            <View className="flex-1">
              <Text className="text-caption text-text-secondary">
                {accountTypeLabel(account.type)}
              </Text>
              <Text weight="bold" className="text-display text-text-primary">
                {formatCurrency(account.balance)}
              </Text>
            </View>
          </View>

          <View className="flex-row gap-3 mt-4">
            <View className="flex-1 rounded-card border border-border p-3">
              <View className="flex-row items-center gap-1.5">
                <View
                  className="w-2 h-2 rounded-pill"
                  style={{ backgroundColor: success }}
                />
                <Text className="text-caption text-text-secondary">
                  In this month
                </Text>
              </View>
              <Text weight="semibold" className="text-body mt-1" style={{ color: success }}>
                {formatCurrency(monthTotals?.incoming ?? 0, { sign: true })}
              </Text>
            </View>
            <View className="flex-1 rounded-card border border-border p-3">
              <View className="flex-row items-center gap-1.5">
                <View
                  className="w-2 h-2 rounded-pill"
                  style={{ backgroundColor: danger }}
                />
                <Text className="text-caption text-text-secondary">
                  Out this month
                </Text>
              </View>
              <Text weight="semibold" className="text-body mt-1" style={{ color: danger }}>
                {formatCurrency(-(monthTotals?.outgoing ?? 0))}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-border">
            <Text className="text-caption text-text-secondary">
              Starting balance
            </Text>
            <Text className="text-caption text-text-primary">
              {formatCurrency(account.startingBalance)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between mt-1.5">
            <Text className="text-caption text-text-secondary">
              Net this month
            </Text>
            <Text
              weight="medium"
              className="text-caption"
              style={{ color: net >= 0 ? success : danger }}
            >
              {formatCurrency(net, { sign: true })}
            </Text>
          </View>
        </View>

        <Text weight="semibold" className="text-h2 text-text-primary mt-5 mb-2">
          Transactions
        </Text>

        {list.length === 0 ? (
          <View className="bg-surface border border-border rounded-card p-5 items-center">
            <Text weight="semibold" className="text-body text-text-primary">
              No transactions yet
            </Text>
            <Text className="text-caption text-text-secondary mt-1 text-center">
              Activity on this account will appear here.
            </Text>
          </View>
        ) : (
          <View className="bg-surface border border-border rounded-card overflow-hidden">
            {list.slice(0, 30).map((transaction, index, arr) => (
              <FinanceTransactionRow
                key={transaction.id}
                transaction={transaction}
                subtitleMode="account"
                divider={index !== arr.length - 1}
                onPress={() =>
                  router.push(
                    `/(tabs)/profile/finance/transaction/${transaction.id}` as any,
                  )
                }
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
