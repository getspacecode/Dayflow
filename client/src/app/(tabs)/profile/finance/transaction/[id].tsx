import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "urql";
import { Trash2 } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import { toast } from "@/components/ui/Toast";
import {
  DeleteFinanceTransactionDocument,
  FinanceTransaction,
  FinanceTransactionQuery,
} from "@/api/finance";
import { FinanceIcon } from "@/components/finance/FinanceUI";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  formatFinanceRepeat,
  formatTransactionAmount,
  formatTransactionDateLong,
  transactionTitle,
} from "@/utils/finance";

function DetailRow({
  label,
  value,
  last,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <>
      <View className="flex-row items-center justify-between px-4 py-3.5">
        <Text className="text-body text-text-secondary">{label}</Text>
        <Text
          weight="medium"
          className="text-body text-text-primary flex-1 text-right ml-4"
          numberOfLines={2}
        >
          {value}
        </Text>
      </View>
      {!last ? <View className="h-px bg-border ml-4" /> : null}
    </>
  );
}

export default function TransactionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const secondary = getColor("textSecondary", isDark);
  const danger = getColor("danger", isDark);
  const success = getColor("success", isDark);

  const [{ data, fetching, error }, reexecute] = useQuery<{
    financeTransaction: FinanceTransaction | null;
  }>({
    query: FinanceTransactionQuery,
    variables: { id },
    pause: !id,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const [{ fetching: deleting, error: deleteError }, deleteTransaction] =
    useMutation<{ deleteFinanceTransaction: boolean }, { id: string }>(
      DeleteFinanceTransactionDocument,
    );

  const transaction = data?.financeTransaction ?? null;

  const handleDelete = () => {
    if (!id) return;
    Alert.alert(
      "Delete transaction",
      "This transaction will be permanently deleted and balances will update.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const result = await deleteTransaction({ id });
            if (result.error || !result.data?.deleteFinanceTransaction) {
              toast(result.error?.message ?? "Could not delete transaction");
              return;
            }
            toast("Transaction deleted");
            router.back();
          },
        },
      ],
    );
  };

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-1 p-4">
          <Header title="Transaction" />
          <ErrorState
            message="We couldn't load your transaction."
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

  if (!transaction) {
    return (
      <SafeAreaView className="flex-1 bg-bg px-4">
        <Header title="Transaction" />
        <View className="flex-1 items-center justify-center">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Transaction not found
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const isTransfer = transaction.type === "transfer";
  const iconName = isTransfer
    ? "arrow-left-right"
    : (transaction.category?.icon ?? "more-horizontal");
  const iconColor = isTransfer
    ? accent
    : (transaction.category?.color ?? secondary);
  const amountColor =
    transaction.type === "income"
      ? success
      : isTransfer
        ? getColor("textPrimary", isDark)
        : danger;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Transaction"
          edit={{
            enabled: true,
            fn: () =>
              router.push(
                `/(modals)/add-transaction?id=${transaction.id}` as any,
              ),
          }}
        />

        <View className="bg-surface border border-border rounded-card items-center p-6 mt-4">
          <FinanceIcon
            name={iconName}
            color={iconColor}
            containerSize={64}
            size={30}
          />
          <Text
            weight="bold"
            className="text-display mt-4"
            style={{ color: amountColor }}
          >
            {formatTransactionAmount(transaction)}
          </Text>
          <Text
            weight="semibold"
            className="text-h2 text-text-primary mt-1 text-center"
          >
            {transactionTitle(transaction)}
          </Text>
          <Text className="text-caption text-text-secondary mt-1">
            {isTransfer
              ? "Transfer"
              : (transaction.category?.name ?? "Uncategorized")}
          </Text>
        </View>

        <View className="bg-surface border border-border rounded-card overflow-hidden mt-4">
          {isTransfer ? (
            <>
              <DetailRow
                label="From"
                value={transaction.fromAccount?.name ?? "Account"}
              />
              <DetailRow
                label="To"
                value={transaction.toAccount?.name ?? "Account"}
              />
            </>
          ) : (
            <>
              <DetailRow
                label="Account"
                value={transaction.account?.name ?? "Account"}
              />
              <DetailRow
                label="Category"
                value={transaction.category?.name ?? "Other"}
              />
            </>
          )}
          <DetailRow
            label="Date"
            value={formatTransactionDateLong(transaction.occurredAt)}
          />
          <DetailRow
            label="Repeat"
            value={formatFinanceRepeat(transaction.repeat)}
          />
          {transaction.note?.trim() ? (
            <DetailRow label="Note" value={transaction.note.trim()} last />
          ) : null}
        </View>

        {deleteError ? (
          <Text className="text-danger text-caption mt-3 text-center">
            {deleteError.message}
          </Text>
        ) : null}

        <Pressable
          onPress={handleDelete}
          disabled={deleting}
          className={`mt-6 h-14 rounded-card bg-danger/10 flex-row items-center justify-center gap-2 active:opacity-70 ${
            deleting ? "opacity-50" : ""
          }`}
        >
          <Trash2 size={20} color={danger} />
          <Text weight="semibold" className="text-body text-danger">
            {deleting ? "Deleting..." : "Delete transaction"}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
