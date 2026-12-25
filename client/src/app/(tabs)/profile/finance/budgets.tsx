import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "urql";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { FinanceAllData, FinanceDataQuery } from "@/api/finance";
import {
  FinanceIcon,
  FinanceProgressBar,
} from "@/components/finance/FinanceUI";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  addMonths,
  budgetRows,
  formatCurrency,
  formatMonthYear,
  monthlyBudgetTotals,
  startOfMonth,
} from "@/utils/finance";

function periodLabel(period: string): string {
  if (period === "weekly") return "Weekly";
  if (period === "yearly") return "Yearly";
  return "Monthly";
}

export default function Budgets() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const secondary = getColor("textSecondary", isDark);
  const danger = getColor("danger", isDark);
  const success = getColor("success", isDark);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));

  const [{ data, error, fetching }, reexecute] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const budgets = useMemo(() => data?.financeBudgets ?? [], [data]);
  const transactions = useMemo(
    () => data?.financeTransactions ?? [],
    [data],
  );
  const rows = useMemo(
    () => budgetRows(budgets, transactions, month),
    [budgets, transactions, month],
  );
  const totals = useMemo(
    () => monthlyBudgetTotals(budgets, transactions, month),
    [budgets, transactions, month],
  );

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Budgets" />
          <ErrorState
            message="We couldn't load your budgets."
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
          title="Budgets"
          add={{
            enabled: true,
            fn: () => router.push("/(modals)/add-budget" as any),
          }}
        />

        <View className="flex-row items-center justify-between mt-4">
          <Pressable
            onPress={() => setMonth((current) => addMonths(current, -1))}
            hitSlop={8}
            className="w-9 h-9 rounded-pill border border-border bg-surface items-center justify-center active:opacity-60"
          >
            <ChevronLeft size={18} color={secondary} />
          </Pressable>
          <Text weight="semibold" className="text-body text-text-primary">
            {formatMonthYear(month)}
          </Text>
          <Pressable
            onPress={() => setMonth((current) => addMonths(current, 1))}
            hitSlop={8}
            className="w-9 h-9 rounded-pill border border-border bg-surface items-center justify-center active:opacity-60"
          >
            <ChevronRight size={18} color={secondary} />
          </Pressable>
        </View>

        {totals.monthly.length > 0 ? (
          <View className="bg-surface border border-border rounded-card p-4 mt-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-caption text-text-secondary">
                Monthly budget
              </Text>
              <Text
                weight="semibold"
                className="text-caption"
                style={{
                  color:
                    totals.percent > 100
                      ? danger
                      : totals.percent >= 85
                        ? "#F59E0B"
                        : success,
                }}
              >
                {totals.percent}%
              </Text>
            </View>
            <View className="flex-row items-end justify-between mt-1">
              <Text weight="bold" className="text-display text-text-primary">
                {formatCurrency(totals.spent)}
              </Text>
              <Text className="text-caption text-text-secondary mb-1">
                of {formatCurrency(totals.limit)}
              </Text>
            </View>
            <View className="mt-3">
              <FinanceProgressBar
                progress={totals.progress}
                color={
                  totals.percent > 100
                    ? danger
                    : totals.percent >= 85
                      ? "#F59E0B"
                      : accent
                }
              />
            </View>
            <Text className="text-caption text-text-secondary mt-2">
              {totals.remaining >= 0
                ? `${formatCurrency(totals.remaining)} left`
                : `${formatCurrency(Math.abs(totals.remaining))} over budget`}
            </Text>
          </View>
        ) : null}

        {rows.length === 0 ? (
          <View className="flex-1 items-center justify-center pt-24">
            <Text weight="semibold" className="text-h2 text-text-secondary">
              No budgets yet
            </Text>
            <Text className="text-body text-text-secondary mt-1 text-center">
              Create a budget to keep your spending on track.
            </Text>
            <Pressable
              onPress={() => router.push("/(modals)/add-budget" as any)}
              className="mt-4 px-4 h-10 rounded-chip bg-accent flex-row items-center gap-1.5 active:opacity-70"
            >
              <Plus size={17} color="#FFFFFF" />
              <Text weight="semibold" className="text-body text-white">
                Add budget
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="mt-5 gap-3">
            {rows.map((row) => {
              const category = row.budget.category;
              const color = category?.color ?? accent;
              const barColor = row.over
                ? danger
                : row.percent >= 85
                  ? "#F59E0B"
                  : color;
              return (
                <Pressable
                  key={row.budget.id}
                  onPress={() =>
                    router.push(
                      `/(modals)/add-budget?id=${row.budget.id}` as any,
                    )
                  }
                  className="bg-surface border border-border rounded-card p-4 active:opacity-70"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-3 flex-1">
                      <FinanceIcon
                        name={category?.icon ?? "more-horizontal"}
                        color={color}
                        containerSize={40}
                        size={20}
                      />
                      <View className="flex-1">
                        <Text
                          weight="semibold"
                          className="text-body text-text-primary"
                        >
                          {category?.name ?? "Category"}
                        </Text>
                        <Text className="text-caption text-text-secondary">
                          {periodLabel(row.budget.period)}
                        </Text>
                      </View>
                    </View>
                    <View className="items-end">
                      <Text weight="semibold" className="text-body text-text-primary">
                        {formatCurrency(row.spent)}
                      </Text>
                      <Text className="text-caption text-text-secondary">
                        of {formatCurrency(row.budget.limitAmount)}
                      </Text>
                    </View>
                  </View>
                  <View className="mt-3">
                    <FinanceProgressBar
                      progress={row.progress}
                      color={barColor}
                    />
                  </View>
                  <View className="flex-row items-center justify-between mt-2">
                    <Text
                      className="text-caption"
                      style={{ color: row.over ? danger : secondary }}
                    >
                      {row.over
                        ? `${formatCurrency(Math.abs(row.remaining))} over budget`
                        : `${formatCurrency(row.remaining)} left`}
                    </Text>
                    <Text
                      weight="medium"
                      className="text-caption"
                      style={{ color: barColor }}
                    >
                      {row.percent}%
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
