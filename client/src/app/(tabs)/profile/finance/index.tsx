import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "urql";
import Svg, { Path } from "react-native-svg";
import {
  ArrowLeftRight,
  ChevronRight,
  CircleDollarSign,
  LayoutGrid,
  PieChart,
  Plus,
  Receipt,
  Tags,
  Wallet,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import {
  FinanceAllData,
  FinanceDataQuery,
  FinanceTransaction,
} from "@/api/finance";
import {
  FinanceProgressBar,
  FinanceTransactionRow,
} from "@/components/finance/FinanceUI";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import {
  balanceSeries,
  formatCurrency,
  monthlyBudgetTotals,
  monthSummary,
  roundMoney,
  startOfMonth,
  transactionTitle,
} from "@/utils/finance";

function Sparkline({
  data,
  color,
}: {
  data: { value: number }[];
  color: string;
}) {
  if (data.length < 2) return null;
  const width = 300;
  const height = 84;
  const values = data.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const padY = 10;
  const usable = height - padY * 2;
  const points = data.map((point, index) => {
    const x = (index / (data.length - 1)) * width;
    const y = padY + (1 - (point.value - min) / range) * usable;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M ${points.join(" L ")}`;
  const area = `${line} L ${width},${height} L 0,${height} Z`;
  return (
    <Svg
      width="100%"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      style={{ marginTop: 12 }}
    >
      <Path d={area} fill={withOpacity(color, 0.12)} />
      <Path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function QuickAction({
  label,
  icon: Icon,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
}) {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  return (
    <Pressable
      onPress={onPress}
      className="flex-1 bg-surface border border-border rounded-card py-3.5 items-center active:opacity-60"
    >
      <View
        className="w-9 h-9 rounded-pill items-center justify-center"
        style={{ backgroundColor: withOpacity(accent, 0.14) }}
      >
        <Icon size={18} color={accent} />
      </View>
      <Text className="text-caption text-text-primary mt-2" weight="medium">
        {label}
      </Text>
    </Pressable>
  );
}

function ManageRow({
  label,
  icon: Icon,
  onPress,
  last,
}: {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  last?: boolean;
}) {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  return (
    <>
      <Pressable
        onPress={onPress}
        className="flex-row items-center justify-between px-4 py-3.5 active:opacity-60"
      >
        <View className="flex-row items-center gap-3">
          <Icon size={19} color={secondary} />
          <Text className="text-body text-text-primary">{label}</Text>
        </View>
        <ChevronRight size={19} color={secondary} />
      </Pressable>
      {!last ? <View className="h-px bg-border ml-11" /> : null}
    </>
  );
}

export default function FinanceHome() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const success = getColor("success", isDark);
  const secondary = getColor("textSecondary", isDark);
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
  const budgets = useMemo(() => data?.financeBudgets ?? [], [data]);
  const bills = useMemo(() => data?.financeBills ?? [], [data]);

  const month = useMemo(() => startOfMonth(new Date()), []);
  const summary = useMemo(
    () => monthSummary(transactions, month),
    [transactions, month],
  );
  const budgetSummary = useMemo(
    () => monthlyBudgetTotals(budgets, transactions, month),
    [budgets, transactions, month],
  );
  const series = useMemo(
    () =>
      balanceSeries(
        accounts.filter((account) => account.includeInTotal),
        transactions,
        6,
      ),
    [accounts, transactions],
  );
  const recent = useMemo(
    () =>
      transactions
        .slice()
        .sort(
          (a, b) =>
            new Date(b.occurredAt).getTime() -
            new Date(a.occurredAt).getTime(),
        )
        .slice(0, 5),
    [transactions],
  );
  const balance = useMemo(
    () =>
      roundMoney(
        accounts
          .filter((account) => account.includeInTotal)
          .reduce((sum, account) => sum + account.balance, 0),
      ),
    [accounts],
  );
  const net = roundMoney(summary.income - summary.spent);
  const upcomingThisWeek = bills.filter((bill) => {
    const date = new Date(bill.nextDue);
    const diff = date.getTime() - new Date().setHours(0, 0, 0, 0);
    return diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
  });

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Finance" />
          <ErrorState
            message="We couldn't load your finance data."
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
        <Header title="Finance" />

        <View className="bg-surface border border-border rounded-card p-4 mt-4">
          <Text className="text-caption text-text-secondary">Total balance</Text>
          <View className="flex-row items-end justify-between mt-1">
            <Text weight="bold" className="text-display text-text-primary">
              {formatCurrency(balance)}
            </Text>
            <Text
              weight="medium"
              className="text-caption mb-1"
              style={{ color: net >= 0 ? success : danger }}
            >
              {formatCurrency(net, { sign: true })} this month
            </Text>
          </View>
          <View className="flex-row items-center justify-between mt-2">
            <Text className="text-caption text-text-secondary">
              {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
            </Text>
            <Text className="text-caption text-text-secondary">
              Spent {formatCurrency(summary.spent)}
            </Text>
          </View>
          <Sparkline data={series} color={accent} />
          <View className="flex-row justify-between mt-1">
            {series.map((point, index) => (
              <Text
                key={`${point.label}-${index}`}
                className="text-caption text-text-secondary"
              >
                {point.label}
              </Text>
            ))}
          </View>
        </View>

        <View className="flex-row gap-3 mt-4">
          <QuickAction
            label="Expense"
            icon={Plus}
            onPress={() =>
              router.push("/(modals)/add-transaction?type=expense" as any)
            }
          />
          <QuickAction
            label="Income"
            icon={CircleDollarSign}
            onPress={() =>
              router.push("/(modals)/add-transaction?type=income" as any)
            }
          />
          <QuickAction
            label="Transfer"
            icon={ArrowLeftRight}
            onPress={() =>
              router.push("/(modals)/add-transaction?type=transfer" as any)
            }
          />
        </View>

        <Pressable
          onPress={() => router.push("/(tabs)/profile/finance/budgets" as any)}
          className="bg-surface border border-border rounded-card p-4 mt-4 active:opacity-70"
        >
          <View className="flex-row items-center justify-between">
            <Text weight="semibold" className="text-h2 text-text-primary">
              Budgets
            </Text>
            <View className="flex-row items-center gap-1">
              <Text className="text-caption text-text-secondary">See all</Text>
              <ChevronRight size={16} color={secondary} />
            </View>
          </View>
          {budgetSummary.monthly.length > 0 ? (
            <>
              <View className="flex-row items-end justify-between mt-3">
                <Text weight="bold" className="text-h1 text-text-primary">
                  {formatCurrency(budgetSummary.spent)}
                </Text>
                <Text className="text-caption text-text-secondary mb-1">
                  of {formatCurrency(budgetSummary.limit)}
                </Text>
              </View>
              <View className="mt-3">
                <FinanceProgressBar
                  progress={budgetSummary.progress}
                  color={
                    budgetSummary.percent > 100
                      ? danger
                      : budgetSummary.percent >= 85
                        ? "#F59E0B"
                        : accent
                  }
                />
              </View>
              <Text className="text-caption text-text-secondary mt-2">
                {budgetSummary.remaining >= 0
                  ? `${formatCurrency(budgetSummary.remaining)} left this month`
                  : `${formatCurrency(Math.abs(budgetSummary.remaining))} over budget`}
              </Text>
            </>
          ) : (
            <Text className="text-body text-text-secondary mt-2">
              Set a monthly budget to track your spending.
            </Text>
          )}
        </Pressable>

        <View className="flex-row items-center justify-between mt-5 mb-2">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Recent transactions
          </Text>
          <Pressable
            onPress={() =>
              router.push("/(tabs)/profile/finance/transactions" as any)
            }
            className="flex-row items-center gap-1 active:opacity-60"
          >
            <Text className="text-caption text-text-secondary">See all</Text>
            <ChevronRight size={16} color={secondary} />
          </Pressable>
        </View>

        {recent.length > 0 ? (
          <View className="bg-surface border border-border rounded-card overflow-hidden">
            {recent.map((transaction, index) => (
              <FinanceTransactionRow
                key={transaction.id}
                transaction={transaction}
                divider={index !== recent.length - 1}
                onPress={() =>
                  router.push(
                    `/(tabs)/profile/finance/transaction/${transaction.id}` as any,
                  )
                }
              />
            ))}
          </View>
        ) : (
          <View className="bg-surface border border-border rounded-card p-5 items-center">
            <View
              className="w-12 h-12 rounded-card items-center justify-center"
              style={{ backgroundColor: withOpacity(accent, 0.14) }}
            >
              <Wallet size={22} color={accent} />
            </View>
            <Text weight="semibold" className="text-body text-text-primary mt-3">
              No transactions yet
            </Text>
            <Text className="text-caption text-text-secondary mt-1 text-center">
              Add your first expense or income to see it here.
            </Text>
            <Pressable
              onPress={() =>
                router.push("/(modals)/add-transaction?type=expense" as any)
              }
              className="mt-4 px-4 h-10 rounded-chip bg-accent items-center justify-center active:opacity-70"
            >
              <Text weight="semibold" className="text-body text-on-accent">
                Add transaction
              </Text>
            </Pressable>
          </View>
        )}

        {upcomingThisWeek.length > 0 ? (
          <Pressable
            onPress={() => router.push("/(tabs)/profile/finance/bills" as any)}
            className="bg-surface border border-border rounded-card p-4 mt-4 flex-row items-center gap-3 active:opacity-70"
          >
            <View
              className="w-10 h-10 rounded-card items-center justify-center"
              style={{ backgroundColor: withOpacity(accent, 0.14) }}
            >
              <Receipt size={19} color={accent} />
            </View>
            <View className="flex-1">
              <Text weight="semibold" className="text-body text-text-primary">
                {upcomingThisWeek.length}{" "}
                {upcomingThisWeek.length === 1 ? "bill" : "bills"} due this week
              </Text>
              <Text className="text-caption text-text-secondary">
                {transactionTitle({
                  id: "bill",
                  type: "expense",
                  title: upcomingThisWeek[0].name,
                  amount: upcomingThisWeek[0].amount,
                  note: null,
                  occurredAt: upcomingThisWeek[0].nextDue,
                  repeat: upcomingThisWeek[0].repeat,
                  categoryId: upcomingThisWeek[0].categoryId,
                  category: upcomingThisWeek[0].category,
                  accountId: upcomingThisWeek[0].accountId,
                  account: upcomingThisWeek[0].account,
                  fromAccountId: null,
                  fromAccount: null,
                  toAccountId: null,
                  toAccount: null,
                } as FinanceTransaction)}{" "}
                · {formatCurrency(upcomingThisWeek[0].amount)}
              </Text>
            </View>
            <ChevronRight size={18} color={secondary} />
          </Pressable>
        ) : null}

        <View className="bg-surface border border-border rounded-card overflow-hidden mt-4">
          <ManageRow
            label="Accounts"
            icon={Wallet}
            onPress={() =>
              router.push("/(tabs)/profile/finance/accounts" as any)
            }
          />
          <ManageRow
            label="Budgets"
            icon={LayoutGrid}
            onPress={() => router.push("/(tabs)/profile/finance/budgets" as any)}
          />
          <ManageRow
            label="Categories"
            icon={Tags}
            onPress={() =>
              router.push("/(tabs)/profile/finance/categories" as any)
            }
          />
          <ManageRow
            label="Reports"
            icon={PieChart}
            onPress={() => router.push("/(tabs)/profile/finance/report" as any)}
          />
          <ManageRow
            label="Bills"
            icon={Receipt}
            onPress={() => router.push("/(tabs)/profile/finance/bills" as any)}
            last
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
