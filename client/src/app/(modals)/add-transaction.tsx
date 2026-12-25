import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "urql";
import {
  Calendar,
  ChevronRight,
  Delete as Backspace,
} from "lucide-react-native";

import {
  DateTimePicker,
  ErrorState,
  Group,
  Input,
  ModalHeader,
  Text,
} from "@/components";
import { Chip } from "@/components/ui/Chips";
import {
  FinanceAccountPicker,
  FinanceCategoryPicker,
  FinanceIcon,
  FinanceSegmented,
  accountTypeIcon,
} from "@/components/finance/FinanceUI";
import {
  CreateFinanceTransactionDocument,
  FinanceAccount,
  FinanceAllData,
  FinanceDataQuery,
  FinanceTransaction,
  FinanceTransactionType,
  FinanceTransactionMutationVars,
  UpdateFinanceTransactionDocument,
} from "@/api/finance";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  defaultCategory,
  parseAmount,
  roundMoney,
} from "@/utils/finance";

const REPEAT_OPTIONS = [
  { value: "never", label: "Never" },
  { value: "daily", label: "Daily" },
  { value: "weekdays", label: "Weekdays" },
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Biweekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

const KEYPAD = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  ".",
  "0",
  "backspace",
];

type TxResult = { createFinanceTransaction?: { id: string } | null; updateFinanceTransaction?: { id: string } | null };

function FieldRow({
  label,
  value,
  iconNode,
  onPress,
}: {
  label: string;
  value: string;
  iconNode: React.ReactNode;
  onPress: () => void;
}) {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 active:opacity-60"
    >
      {iconNode}
      <View className="flex-1">
        <Text className="text-caption text-text-secondary">{label}</Text>
        <Text weight="medium" className="text-body text-text-primary mt-0.5">
          {value}
        </Text>
      </View>
      <ChevronRight size={18} color={secondary} />
    </Pressable>
  );
}

type TransactionParams = {
  id?: string;
  type?: string;
  accountId?: string;
};

export default function AddTransaction() {
  const params = useLocalSearchParams<TransactionParams>();
  const isEditing = Boolean(params.id);
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);

  const [{ data, fetching, error }, reexecute] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader
          title={isEditing ? "Edit transaction" : "New transaction"}
          onCancel={() => router.back()}
        />
        <ErrorState
          message="We couldn't load your finance data."
          onRetry={() => reexecute({ requestPolicy: "network-only" })}
        />
      </SafeAreaView>
    );
  }

  if (fetching || !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator color={accent} />
      </SafeAreaView>
    );
  }

  const existing =
    isEditing && params.id
      ? (data.financeTransactions ?? []).find((tx) => tx.id === params.id) ??
        null
      : null;

  if (isEditing && !existing) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader
          title="Edit transaction"
          onCancel={() => router.back()}
        />
        <View className="flex-1 items-center justify-center">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Transaction not found
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <TransactionForm data={data} existing={existing} params={params} />
  );
}

function TransactionForm({
  data,
  existing,
  params,
}: {
  data: FinanceAllData;
  existing: FinanceTransaction | null;
  params: TransactionParams;
}) {
  const isEditing = Boolean(params.id);
  const { isDark } = useTheme();
  const primary = getColor("textPrimary", isDark);
  const secondary = getColor("textSecondary", isDark);
  const accent = getColor("accent", isDark);
  const danger = getColor("danger", isDark);
  const success = getColor("success", isDark);

  const accounts = data.financeAccounts ?? [];
  const categories = data.financeCategories ?? [];
  const requestedType: FinanceTransactionType =
    existing?.type ??
    (params.type === "income" ||
    params.type === "transfer" ||
    params.type === "expense"
      ? params.type
      : "expense");
  const initialAccountId =
    accounts.find((account) => account.id === params.accountId)?.id ??
    accounts[0]?.id ??
    null;

  const [txType, setTxType] = useState<FinanceTransactionType>(requestedType);
  const [amount, setAmount] = useState(() =>
    existing ? String(existing.amount) : "",
  );
  const [title, setTitle] = useState(() => existing?.title ?? "");
  const [note, setNote] = useState(() => existing?.note ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(() =>
    existing
      ? existing.categoryId
      : (defaultCategory(
          categories,
          requestedType === "income" ? "income" : "expense",
        )?.id ?? null),
  );
  const [accountId, setAccountId] = useState<string | null>(() =>
    existing ? existing.accountId : initialAccountId,
  );
  const [fromAccountId, setFromAccountId] = useState<string | null>(() =>
    existing ? existing.fromAccountId : initialAccountId,
  );
  const [toAccountId, setToAccountId] = useState<string | null>(() =>
    existing
      ? existing.toAccountId
      : (accounts.find((account) => account.id !== initialAccountId)?.id ??
        null),
  );
  const [occurredAt, setOccurredAt] = useState(() => {
    if (!existing) return new Date();
    const parsed = new Date(existing.occurredAt);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  });
  const [repeat, setRepeat] = useState(() => existing?.repeat || "never");
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [accountPicker, setAccountPicker] = useState<
    "account" | "from" | "to" | null
  >(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const [{ fetching: creating, error: createError }, createTransaction] =
    useMutation<TxResult, FinanceTransactionMutationVars>(
      CreateFinanceTransactionDocument,
    );
  const [{ fetching: updating, error: updateError }, updateTransaction] =
    useMutation<TxResult, FinanceTransactionMutationVars & { id: string }>(
      UpdateFinanceTransactionDocument,
    );

  const selectedCategory =
    categories.find((category) => category.id === categoryId) ?? null;
  const selectedAccount =
    accounts.find((account) => account.id === accountId) ?? null;
  const fromAccount =
    accounts.find((account) => account.id === fromAccountId) ?? null;
  const toAccount =
    accounts.find((account) => account.id === toAccountId) ?? null;

  const amountValue = parseAmount(amount);
  const validTarget =
    txType === "transfer"
      ? Boolean(
          fromAccountId &&
            toAccountId &&
            fromAccountId !== toAccountId,
        )
      : Boolean(accountId && categoryId);
  const canSave =
    amountValue > 0 &&
    validTarget &&
    !creating &&
    !updating;

  const changeType = (next: FinanceTransactionType) => {
    if (next === txType) return;
    setTxType(next);
    setCategoryId(
      defaultCategory(categories, next === "income" ? "income" : "expense")
        ?.id ?? null,
    );
    if (next === "transfer") {
      const from = accountId ?? fromAccountId ?? accounts[0]?.id ?? null;
      setFromAccountId(from);
      if (!toAccountId || toAccountId === from) {
        setToAccountId(
          accounts.find((account) => account.id !== from)?.id ?? null,
        );
      }
    } else if (!accountId) {
      setAccountId(fromAccountId ?? accounts[0]?.id ?? null);
    }
  };

  const handleKey = (key: string) => {
    if (key === "backspace") {
      setAmount((prev) => prev.slice(0, -1));
      return;
    }
    if (key === ".") {
      if (amount.includes(".")) return;
      setAmount((prev) => (prev ? `${prev}.` : "0."));
      return;
    }
    if (amount.includes(".") && amount.split(".")[1]?.length >= 2) return;
    if (amount === "0") {
      setAmount(key);
      return;
    }
    if (amount.replace(".", "").length >= 9) return;
    setAmount((prev) => `${prev}${key}`);
  };

  const handleSave = async () => {
    if (!canSave) return;
    setLocalError(null);
    const variables: FinanceTransactionMutationVars = {
      type: txType,
      amount: roundMoney(amountValue),
      title: title.trim() || null,
      note: note.trim() || null,
      occurredAt: occurredAt.toISOString(),
      repeat,
      categoryId: txType === "transfer" ? null : categoryId,
      accountId: txType === "transfer" ? null : accountId,
      fromAccountId: txType === "transfer" ? fromAccountId : null,
      toAccountId: txType === "transfer" ? toAccountId : null,
    };

    if (isEditing && params.id) {
      const result = await updateTransaction({
        ...variables,
        id: params.id,
      });
      if (result.error || !result.data?.updateFinanceTransaction) {
        setLocalError(
          result.error?.message ?? "Could not update transaction.",
        );
        return;
      }
    } else {
      const result = await createTransaction(variables);
      if (result.error || !result.data?.createFinanceTransaction) {
        setLocalError(
          result.error?.message ?? "Could not create transaction.",
        );
        return;
      }
    }
    router.back();
  };

  const typeTitle =
    txType === "income"
      ? "New income"
      : txType === "transfer"
        ? "New transfer"
        : "New expense";
  const amountColor =
    txType === "income"
      ? success
      : txType === "transfer"
        ? primary
        : danger;
  const mutationError = createError ?? updateError;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ModalHeader
          title={isEditing ? "Edit transaction" : typeTitle}
          onCancel={() => router.back()}
          onSave={handleSave}
          isSaving={creating || updating}
          disabled={!canSave}
        />

        {localError || mutationError ? (
          <Text className="text-danger text-caption px-4 pb-1">
            {localError ?? mutationError?.message}
          </Text>
        ) : null}

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <FinanceSegmented<FinanceTransactionType>
            options={[
              { id: "expense", label: "Expense" },
              { id: "income", label: "Income" },
              { id: "transfer", label: "Transfer" },
            ]}
            value={txType}
            onChange={changeType}
            activeColor={txType === "income" ? success : accent}
          />

          <View className="items-center mt-5 mb-2">
            <Text className="text-caption text-text-secondary">Amount</Text>
            <Text
              weight="bold"
              className="text-display mt-1"
              style={{ color: amountColor }}
            >
              €{amount || "0"}
            </Text>
          </View>

          <View className="bg-surface border border-border rounded-card p-2">
            {[0, 1, 2, 3].map((row) => (
              <View key={row} className="flex-row">
                {KEYPAD.slice(row * 3, row * 3 + 3).map((key) => (
                  <View
                    key={key}
                    className="items-center justify-center"
                    style={{ width: "33.3333%", padding: 3 }}
                  >
                    <Pressable
                      onPress={() => handleKey(key)}
                      className="w-full h-12 rounded-chip items-center justify-center active:bg-border/50"
                    >
                      {key === "backspace" ? (
                        <Backspace size={22} color={secondary} />
                      ) : (
                        <Text weight="semibold" className="text-h2 text-text-primary">
                          {key}
                        </Text>
                      )}
                    </Pressable>
                  </View>
                ))}
              </View>
            ))}
          </View>

          <View className="mt-4">
            <Group>
              {txType === "transfer" ? (
                <>
                  <FieldRow
                    label="From account"
                    value={fromAccount?.name ?? "Choose account"}
                    iconNode={
                      <FinanceIcon
                        name={
                          fromAccount
                            ? accountTypeIcon(fromAccount.type)
                            : "credit-card"
                        }
                        color={fromAccount?.color ?? accent}
                        containerSize={38}
                        size={19}
                      />
                    }
                    onPress={() => setAccountPicker("from")}
                  />
                  <FieldRow
                    label="To account"
                    value={toAccount?.name ?? "Choose account"}
                    iconNode={
                      <FinanceIcon
                        name={
                          toAccount
                            ? accountTypeIcon(toAccount.type)
                            : "credit-card"
                        }
                        color={toAccount?.color ?? accent}
                        containerSize={38}
                        size={19}
                      />
                    }
                    onPress={() => setAccountPicker("to")}
                  />
                </>
              ) : (
                <>
                  <FieldRow
                    label="Category"
                    value={selectedCategory?.name ?? "Choose category"}
                    iconNode={
                      <FinanceIcon
                        name={selectedCategory?.icon ?? "more-horizontal"}
                        color={selectedCategory?.color ?? accent}
                        containerSize={38}
                        size={19}
                      />
                    }
                    onPress={() => setCategoryPickerOpen(true)}
                  />
                  <FieldRow
                    label="Account"
                    value={selectedAccount?.name ?? "Choose account"}
                    iconNode={
                      <FinanceIcon
                        name={
                          selectedAccount
                            ? accountTypeIcon(selectedAccount.type)
                            : "credit-card"
                        }
                        color={selectedAccount?.color ?? accent}
                        containerSize={38}
                        size={19}
                      />
                    }
                    onPress={() => setAccountPicker("account")}
                  />
                </>
              )}
            </Group>
          </View>

          <View className="mt-4">
            <Input
              placeholder={
                txType === "transfer"
                  ? "Title (optional)"
                  : txType === "income"
                    ? "Source (optional)"
                    : "Merchant or title (optional)"
              }
              value={title}
              onChangeText={setTitle}
              maxLength={255}
            />
          </View>

          <View className="mt-3">
            <Input
              multiline
              placeholder="Note (optional)"
              value={note}
              onChangeText={setNote}
              numberOfLines={3}
            />
          </View>

          <View className="mt-4">
            <Group>
              <DateTimePicker
                label="Date"
                icon={Calendar}
                date={occurredAt}
                dateOnly
                noDateLabel="Today"
                onDateChange={(next) => {
                  if (!next) return;
                  setOccurredAt((prev) => {
                    const base = new Date(prev);
                    return new Date(
                      next.getFullYear(),
                      next.getMonth(),
                      next.getDate(),
                      base.getHours(),
                      base.getMinutes(),
                    );
                  });
                }}
              />
            </Group>
          </View>

          <Text className="text-caption text-text-secondary mt-4 mb-2">
            Repeat
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="flex-grow-0"
          >
            <View className="flex-row gap-2">
              {REPEAT_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={repeat === option.value}
                  onPress={() => setRepeat(option.value)}
                />
              ))}
            </View>
          </ScrollView>
        </ScrollView>
      </KeyboardAvoidingView>

      <FinanceCategoryPicker
        visible={categoryPickerOpen}
        onClose={() => setCategoryPickerOpen(false)}
        categories={categories}
        type={txType === "income" ? "income" : "expense"}
        selectedId={categoryId}
        onSelect={(category) => setCategoryId(category.id)}
      />

      <FinanceAccountPicker
        visible={accountPicker !== null}
        onClose={() => setAccountPicker(null)}
        accounts={accounts}
        selectedId={
          accountPicker === "account"
            ? accountId
            : accountPicker === "from"
              ? fromAccountId
              : toAccountId
        }
        onSelect={(account: FinanceAccount) => {
          if (accountPicker === "account") setAccountId(account.id);
          if (accountPicker === "from") {
            setFromAccountId(account.id);
            if (toAccountId === account.id) {
              setToAccountId(
                accounts.find((item) => item.id !== account.id)?.id ?? null,
              );
            }
          }
          if (accountPicker === "to") {
            setToAccountId(account.id);
            if (fromAccountId === account.id) {
              setFromAccountId(
                accounts.find((item) => item.id !== account.id)?.id ?? null,
              );
            }
          }
        }}
      />
    </SafeAreaView>
  );
}
