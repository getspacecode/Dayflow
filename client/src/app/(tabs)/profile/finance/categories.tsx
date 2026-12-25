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
import { ChevronRight } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import {
  FinanceAllData,
  FinanceCategory,
  FinanceDataQuery,
  FinanceTransaction,
} from "@/api/finance";
import { FinanceIcon } from "@/components/finance/FinanceUI";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";

function countFor(categoryId: string, transactions: FinanceTransaction[]) {
  return transactions.filter((tx) => tx.categoryId === categoryId).length;
}

function CategorySection({
  title,
  categories,
  transactions,
}: {
  title: string;
  categories: FinanceCategory[];
  transactions: FinanceTransaction[];
}) {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  return (
    <View className="mt-5">
      <Text weight="semibold" className="text-h2 text-text-primary mb-2">
        {title}
      </Text>
      <View className="bg-surface border border-border rounded-card overflow-hidden">
        {categories.map((category, index) => {
          const count = countFor(category.id, transactions);
          return (
            <View key={category.id}>
              <Pressable
                onPress={() =>
                  router.push(
                    `/(modals)/add-category?id=${category.id}` as any,
                  )
                }
                className="flex-row items-center gap-3 px-4 py-3 active:opacity-60"
              >
                <FinanceIcon
                  name={category.icon}
                  color={category.color}
                  containerSize={40}
                  size={20}
                />
                <View className="flex-1">
                  <Text
                    weight="medium"
                    className="text-body text-text-primary"
                  >
                    {category.name}
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {count} {count === 1 ? "transaction" : "transactions"}
                  </Text>
                </View>
                <ChevronRight size={18} color={secondary} />
              </Pressable>
              {index !== categories.length - 1 ? (
                <View className="h-px bg-border ml-15" />
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function Categories() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);

  const [{ data, error, fetching }, reexecute] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const categories = useMemo(() => data?.financeCategories ?? [], [data]);
  const transactions = useMemo(
    () => data?.financeTransactions ?? [],
    [data],
  );

  const expense = useMemo(
    () => categories.filter((category) => category.type === "expense"),
    [categories],
  );
  const income = useMemo(
    () => categories.filter((category) => category.type === "income"),
    [categories],
  );

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Categories" />
          <ErrorState
            message="We couldn't load your categories."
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
          title="Categories"
          add={{
            enabled: true,
            fn: () => router.push("/(modals)/add-category" as any),
          }}
        />

        <CategorySection
          title="Expenses"
          categories={expense}
          transactions={transactions}
        />
        <CategorySection
          title="Income"
          categories={income}
          transactions={transactions}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
