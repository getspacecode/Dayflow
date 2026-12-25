import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "urql";
import { ChevronRight, Plus, Receipt } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { FinanceAllData, FinanceBill, FinanceDataQuery } from "@/api/finance";
import { FinanceIcon } from "@/components/finance/FinanceUI";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import {
  formatCurrency,
  formatDueDate,
  formatFinanceRepeat,
  groupBills,
} from "@/utils/finance";

function BillRow({
  bill,
  last,
}: {
  bill: FinanceBill;
  last?: boolean;
}) {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  return (
    <>
      <Pressable
        onPress={() => router.push(`/(modals)/add-bill?id=${bill.id}` as any)}
        className="flex-row items-center gap-3 px-4 py-3.5 active:opacity-60"
      >
        <FinanceIcon
          name={bill.category?.icon ?? "receipt"}
          color={bill.category?.color ?? getColor("accent", isDark)}
        />
        <View className="flex-1">
          <Text
            weight="medium"
            className="text-body text-text-primary"
            numberOfLines={1}
          >
            {bill.name}
          </Text>
          <Text
            className="text-caption text-text-secondary"
            numberOfLines={1}
          >
            {formatDueDate(bill.nextDue)} · {formatFinanceRepeat(bill.repeat)}
          </Text>
        </View>
        <View className="items-end flex-row items-center gap-2">
          <Text weight="semibold" className="text-body text-text-primary">
            {formatCurrency(bill.amount)}
          </Text>
          <ChevronRight size={18} color={secondary} />
        </View>
      </Pressable>
      {!last ? <View className="h-px bg-border ml-15" /> : null}
    </>
  );
}

export default function Bills() {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);

  const [{ data, error, fetching }, reexecute] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const bills = data?.financeBills ?? [];
  const { dueThisWeek, later } = groupBills(bills);
  const weeklyTotal = dueThisWeek.reduce((sum, bill) => sum + bill.amount, 0);

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Bills" />
          <ErrorState
            message="We couldn't load your bills."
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
        <Header
          title="Bills"
          add={{
            enabled: true,
            fn: () => router.push("/(modals)/add-bill" as any),
          }}
        />

        {bills.length === 0 ? (
          <View className="items-center justify-center pt-24">
            <View
              className="w-14 h-14 rounded-card items-center justify-center"
              style={{ backgroundColor: withOpacity(accent, 0.14) }}
            >
              <Receipt size={26} color={accent} />
            </View>
            <Text
              weight="semibold"
              className="text-h2 text-text-secondary mt-4"
            >
              No bills yet
            </Text>
            <Text className="text-body text-text-secondary mt-1 text-center">
              Add recurring bills and get reminded before they are due.
            </Text>
            <Pressable
              onPress={() => router.push("/(modals)/add-bill" as any)}
              className="mt-4 px-4 h-10 rounded-chip bg-accent flex-row items-center gap-1.5 active:opacity-70"
            >
              <Plus size={17} color="#FFFFFF" />
              <Text weight="semibold" className="text-body text-white">
                Add bill
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View className="bg-surface border border-border rounded-card p-4 mt-4 flex-row items-center justify-between">
              <View>
                <Text className="text-caption text-text-secondary">
                  Due this week
                </Text>
                <Text
                  weight="bold"
                  className="text-h1 text-text-primary mt-0.5"
                >
                  {formatCurrency(weeklyTotal)}
                </Text>
              </View>
              <View className="items-end">
                <Text weight="semibold" className="text-h1 text-text-primary">
                  {dueThisWeek.length}
                </Text>
                <Text className="text-caption text-text-secondary">
                  {dueThisWeek.length === 1 ? "bill" : "bills"}
                </Text>
              </View>
            </View>

            {dueThisWeek.length > 0 ? (
              <View className="mt-5">
                <Text
                  weight="semibold"
                  className="text-h2 text-text-primary mb-2"
                >
                  Due this week
                </Text>
                <View className="bg-surface border border-border rounded-card overflow-hidden">
                  {dueThisWeek.map((bill, index) => (
                    <BillRow
                      key={bill.id}
                      bill={bill}
                      last={index === dueThisWeek.length - 1}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {later.length > 0 ? (
              <View className="mt-5">
                <Text
                  weight="semibold"
                  className="text-h2 text-text-primary mb-2"
                >
                  Later
                </Text>
                <View className="bg-surface border border-border rounded-card overflow-hidden">
                  {later.map((bill, index) => (
                    <BillRow
                      key={bill.id}
                      bill={bill}
                      last={index === later.length - 1}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {dueThisWeek.length === 0 && later.length === 0 ? (
              <View className="items-center justify-center pt-20">
                <Text className="text-body text-text-secondary">
                  No upcoming bills
                </Text>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
