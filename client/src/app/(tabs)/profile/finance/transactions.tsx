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
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { Chip } from "@/components/ui/Chips";
import {
  FinanceAllData,
  FinanceDataQuery,
} from "@/api/finance";
import {
  FinanceSegmented,
  FinanceTransactionRow,
} from "@/components/finance/FinanceUI";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  addMonths,
  filterTransactions,
  formatCurrency,
  formatMonthYear,
  groupTransactionsByDay,
  monthTransactions,
  startOfMonth,
} from "@/utils/finance";

type KindFilter = "all" | "expense" | "income";

export default function Transactions() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const secondary = getColor("textSecondary", isDark);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [kind, setKind] = useState<KindFilter>("all");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [{ data, error, fetching }, reexecute] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const transactions = useMemo(
    () => data?.financeTransactions ?? [],
    [data],
  );
  const accounts = useMemo(() => data?.financeAccounts ?? [], [data]);

  const filtered = useMemo(() => {
    return filterTransactions(monthTransactions(transactions, month), {
      kind: kind === "all" ? "all" : kind,
      search,
      accountId,
    });
  }, [transactions, month, kind, search, accountId]);

  const groups = useMemo(() => groupTransactionsByDay(filtered), [filtered]);
  const monthTotal = useMemo(
    () =>
      filtered
        .filter((tx) => tx.type !== "transfer")
        .reduce(
          (sum, tx) => sum + (tx.type === "expense" ? -tx.amount : tx.amount),
          0,
        ),
    [filtered],
  );

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Transactions" />
          <ErrorState
            message="We couldn't load your transactions."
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

  const resetFilters = () => {
    setKind("all");
    setAccountId(null);
    setSearch("");
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 px-4 pt-0">
        <Header
          title="Transactions"
          search={{
            enabled: true,
            active: searchOpen,
            fn: () => {
              setSearchOpen((open) => !open);
              if (searchOpen) setSearch("");
            },
          }}
          add={{
            enabled: true,
            fn: () =>
              router.push("/(modals)/add-transaction?type=expense" as any),
          }}
        />

        {searchOpen ? (
          <Input
            autoFocus
            placeholder="Search transactions"
            className="mt-4"
            icon={Search}
            value={search}
            onChangeText={setSearch}
          />
        ) : null}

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

        <View className="mt-3">
          <FinanceSegmented<KindFilter>
            options={[
              { id: "all", label: "All" },
              { id: "expense", label: "Expenses" },
              { id: "income", label: "Income" },
            ]}
            value={kind}
            onChange={setKind}
          />
        </View>

        {accounts.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-3 flex-grow-0"
          >
            <View className="flex-row gap-2">
              <Chip
                label="All accounts"
                selected={!accountId}
                onPress={() => setAccountId(null)}
              />
              {accounts.map((account) => (
                <Chip
                  key={account.id}
                  label={account.name}
                  selected={accountId === account.id}
                  onPress={() => setAccountId(account.id)}
                />
              ))}
            </View>
          </ScrollView>
        ) : null}

        <View className="flex-row items-center justify-between mt-4 mb-1">
          <Text className="text-caption text-text-secondary">
            {filtered.length}{" "}
            {filtered.length === 1 ? "transaction" : "transactions"}
          </Text>
          <Text
            weight="semibold"
            className="text-caption"
            style={{
              color:
                monthTotal > 0
                  ? getColor("success", isDark)
                  : getColor("textPrimary", isDark),
            }}
          >
            {formatCurrency(monthTotal, { sign: true })}
          </Text>
        </View>

        {groups.length === 0 ? (
          <View className="flex-1 items-center justify-center pb-20">
            <Text weight="semibold" className="text-h2 text-text-secondary">
              {search || kind !== "all" || accountId
                ? "No matching transactions"
                : "No transactions yet"}
            </Text>
            <Text className="text-body text-text-secondary mt-1 text-center">
              {search || kind !== "all" || accountId
                ? "Try adjusting your filters."
                : "Add your first transaction to get started."}
            </Text>
            {search || kind !== "all" || accountId ? (
              <Pressable
                onPress={resetFilters}
                className="mt-4 px-4 h-10 rounded-chip border border-border bg-surface items-center justify-center active:opacity-60"
              >
                <Text weight="medium" className="text-body text-text-primary">
                  Clear filters
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() =>
                  router.push("/(modals)/add-transaction?type=expense" as any)
                }
                className="mt-4 px-4 h-10 rounded-chip bg-accent flex-row items-center gap-1.5 active:opacity-70"
              >
                <Plus size={17} color="#FFFFFF" />
                <Text
                  weight="semibold"
                  className="text-body"
                  style={{ color: "#FFFFFF" }}
                >
                  Add transaction
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingBottom: 48, paddingTop: 8 }}
            showsVerticalScrollIndicator={false}
          >
            {groups.map((group) => (
              <View key={group.key} className="mb-4">
                <View className="flex-row items-center justify-between mb-2 px-1">
                  <Text className="text-caption text-text-secondary">
                    {group.label}
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {formatCurrency(group.total)}
                  </Text>
                </View>
                <View className="bg-surface border border-border rounded-card overflow-hidden">
                  {group.transactions.map((transaction, index) => (
                    <FinanceTransactionRow
                      key={transaction.id}
                      transaction={transaction}
                      divider={index !== group.transactions.length - 1}
                      onPress={() =>
                        router.push(
                          `/(tabs)/profile/finance/transaction/${transaction.id}` as any,
                        )
                      }
                    />
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
