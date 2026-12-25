import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "urql";
import { TrendingDown, TrendingUp } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { FinanceAllData, FinanceDataQuery } from "@/api/finance";
import {
  FinanceProgressBar,
  FinanceSegmented,
} from "@/components/finance/FinanceUI";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  categoryBreakdown,
  formatCurrency,
  monthlySpendSeries,
  reportRange,
  roundMoney,
  transactionsInRange,
  type ReportPeriod,
} from "@/utils/finance";

function rangeLabel(period: ReportPeriod, start: Date, end: Date): string {
  if (period === "month") {
    return start.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }
  if (period === "year") return String(start.getFullYear());
  const last = new Date(end.getTime() - 24 * 60 * 60 * 1000);
  return `${start.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  })} – ${last.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  })}`;
}

export default function Report() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const success = getColor("success", isDark);
  const danger = getColor("danger", isDark);
  const [period, setPeriod] = useState<ReportPeriod>("month");

  const [{ data, error, fetching }, reexecute] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const transactions = useMemo(
    () => data?.financeTransactions ?? [],
    [data],
  );
  const categories = useMemo(() => data?.financeCategories ?? [], [data]);
  const anchor = useMemo(() => new Date(), []);
  const range = useMemo(() => reportRange(period, anchor), [period, anchor]);

  const stats = useMemo(() => {
    const current = transactionsInRange(
      transactions,
      range.start,
      range.end,
    );
    const previous = transactionsInRange(
      transactions,
      range.previousStart,
      range.previousEnd,
    );
    const spent = roundMoney(
      current
        .filter((tx) => tx.type === "expense")
        .reduce((sum, tx) => sum + tx.amount, 0),
    );
    const income = roundMoney(
      current
        .filter((tx) => tx.type === "income")
        .reduce((sum, tx) => sum + tx.amount, 0),
    );
    const previousSpent = roundMoney(
      previous
        .filter((tx) => tx.type === "expense")
        .reduce((sum, tx) => sum + tx.amount, 0),
    );
    const change =
      previousSpent > 0
        ? Math.round(((spent - previousSpent) / previousSpent) * 100)
        : null;
    return { spent, income, net: roundMoney(income - spent), change };
  }, [transactions, range]);

  const breakdown = useMemo(
    () =>
      categoryBreakdown(
        transactions,
        categories,
        range.start,
        range.end,
        "expense",
      ),
    [transactions, categories, range],
  );
  const trend = useMemo(
    () => monthlySpendSeries(transactions, 6, anchor),
    [transactions, anchor],
  );
  const maxTrend = Math.max(1, ...trend.map((point) => point.value));

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Report" />
          <ErrorState
            message="We couldn't load your report."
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

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <Header title="Reports" />

        <View className="mt-4">
          <FinanceSegmented<ReportPeriod>
            options={[
              { id: "week", label: "Week" },
              { id: "month", label: "Month" },
              { id: "year", label: "Year" },
            ]}
            value={period}
            onChange={setPeriod}
          />
        </View>

        <Text className="text-caption text-text-secondary mt-4">
          {rangeLabel(period, range.start, range.end)}
        </Text>

        <View className="bg-surface border border-border rounded-card p-4 mt-2">
          <Text className="text-caption text-text-secondary">Total spent</Text>
          <Text weight="bold" className="text-display text-text-primary mt-1">
            {formatCurrency(stats.spent)}
          </Text>
          {stats.change !== null ? (
            <View className="flex-row items-center gap-1.5 mt-2">
              {stats.change <= 0 ? (
                <TrendingDown size={15} color={success} />
              ) : (
                <TrendingUp size={15} color={danger} />
              )}
              <Text
                weight="medium"
                className="text-caption"
                style={{ color: stats.change <= 0 ? success : danger }}
              >
                {Math.abs(stats.change)}% {stats.change <= 0 ? "less" : "more"}{" "}
                than previous period
              </Text>
            </View>
          ) : (
            <Text className="text-caption text-text-secondary mt-2">
              No spending recorded in the previous period.
            </Text>
          )}

          <View className="flex-row gap-3 mt-4 pt-4 border-t border-border">
            <View className="flex-1">
              <Text className="text-caption text-text-secondary">Income</Text>
              <Text
                weight="semibold"
                className="text-body mt-0.5"
                style={{ color: success }}
              >
                {formatCurrency(stats.income, { sign: true })}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-caption text-text-secondary">Net</Text>
              <Text
                weight="semibold"
                className="text-body mt-0.5"
                style={{ color: stats.net >= 0 ? success : danger }}
              >
                {formatCurrency(stats.net, { sign: true })}
              </Text>
            </View>
          </View>
        </View>

        <Text weight="semibold" className="text-h2 text-text-primary mt-5 mb-2">
          Spending by category
        </Text>
        {breakdown.items.length === 0 ? (
          <View className="bg-surface border border-border rounded-card p-5 items-center">
            <Text weight="semibold" className="text-body text-text-primary">
              No spending
            </Text>
            <Text className="text-caption text-text-secondary mt-1 text-center">
              Spending in this period will appear here.
            </Text>
          </View>
        ) : (
          <View className="bg-surface border border-border rounded-card p-4 gap-4">
            {breakdown.items.map((item) => (
              <View key={item.categoryId}>
                <View className="flex-row items-center justify-between mb-1.5">
                  <View className="flex-row items-center gap-2 flex-1">
                    <View
                      className="w-2.5 h-2.5 rounded-pill"
                      style={{ backgroundColor: item.color }}
                    />
                    <Text
                      className="text-body text-text-primary flex-1"
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <Text className="text-caption text-text-secondary">
                      {item.share}%
                    </Text>
                  </View>
                  <Text
                    weight="semibold"
                    className="text-body text-text-primary ml-3"
                  >
                    {formatCurrency(item.amount)}
                  </Text>
                </View>
                <FinanceProgressBar
                  progress={item.share / 100}
                  color={item.color}
                />
              </View>
            ))}
          </View>
        )}

        <Text weight="semibold" className="text-h2 text-text-primary mt-5 mb-2">
          Last 6 months
        </Text>
        <View className="bg-surface border border-border rounded-card p-4">
          <View className="flex-row items-end justify-between" style={{ height: 124 }}>
            {trend.map((point, index) => {
              const height =
                point.value > 0
                  ? Math.max(6, Math.round((point.value / maxTrend) * 88))
                  : 3;
              return (
                <View
                  key={`${point.label}-${index}`}
                  className="items-center flex-1"
                >
                  <View className="h-24 justify-end items-center">
                    <View
                      style={{
                        width: 20,
                        height,
                        borderRadius: 4,
                        backgroundColor:
                          point.value > 0 ? accent : getColor("border", isDark),
                      }}
                    />
                  </View>
                  <Text className="text-caption text-text-secondary mt-1.5">
                    {point.label}
                  </Text>
                </View>
              );
            })}
          </View>
          <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-border">
            <Text className="text-caption text-text-secondary">
              6-month spending
            </Text>
            <Text className="text-caption text-text-primary" weight="medium">
              {formatCurrency(
                roundMoney(trend.reduce((sum, point) => sum + point.value, 0)),
              )}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
