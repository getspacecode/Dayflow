import { useState } from "react";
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
import {
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Euro,
  Repeat,
  Trash2,
} from "lucide-react-native";

import {
  Group,
  Input,
  ModalHeader,
  Popup,
  Text,
  toast,
} from "@/components";
import {
  CreateFinanceBillDocument,
  DeleteFinanceBillDocument,
  FinanceAccount,
  FinanceAllData,
  FinanceBill,
  FinanceCategory,
  FinanceDataQuery,
  UpdateFinanceBillDocument,
} from "@/api/finance";
import {
  FinanceAccountPicker,
  FinanceCategoryPicker,
  FinanceIcon,
  accountTypeIcon,
} from "@/components/finance/FinanceUI";
import DateTimePicker from "@/components/selectors/DateTimePicker";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  billReminderLabel,
  defaultCategory,
  formatAmountInput,
  formatDateInput,
  formatFinanceRepeat,
  parseAmount,
  parseDateInput,
} from "@/utils/finance";

const BILL_REPEATS = ["never", "weekly", "biweekly", "monthly", "yearly"];
const REMINDER_OPTIONS = [0, 1, 2, 3, 5, 7];

type BillVars = {
  name: string;
  amount: number;
  categoryId: string;
  accountId: string;
  repeat: string;
  nextDue: string;
  reminderDays: number;
};

type BillParams = { id?: string };

function defaultNextDue() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 1);
  return date;
}

export default function AddBill() {
  const { id } = useLocalSearchParams<BillParams>();
  const isEditing = Boolean(id);
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);

  const [{ data, fetching, error }] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });

  const existing =
    isEditing && id
      ? (data?.financeBills ?? []).find((bill) => bill.id === id) ?? null
      : null;

  if (fetching && !data) {
    return (
      <SafeAreaView className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator color={accent} />
      </SafeAreaView>
    );
  }

  if (isEditing && !existing) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader title="Edit bill" onCancel={() => router.back()} />
        <View className="flex-1 items-center justify-center px-4">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Bill not found
          </Text>
          {error ? (
            <Text className="text-danger text-caption mt-2">
              {error.message}
            </Text>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  if (!data) return null;

  return (
    <BillForm key={existing?.id ?? "new"} data={data} existing={existing} />
  );
}

function BillForm({
  data,
  existing,
}: {
  data: FinanceAllData;
  existing: FinanceBill | null;
}) {
  const isEditing = Boolean(existing);
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const accent = getColor("accent", isDark);
  const border = getColor("border", isDark);
  const danger = getColor("danger", isDark);

  const accounts = data.financeAccounts ?? [];
  const categories = data.financeCategories ?? [];
  const expenseCategories = categories.filter(
    (category) => category.type === "expense",
  );
  const defaultExpense =
    expenseCategories.find(
      (category) => category.name.toLowerCase() === "bills",
    ) ?? defaultCategory(categories, "expense");

  const [name, setName] = useState(() => existing?.name ?? "");
  const [amount, setAmount] = useState(() =>
    existing ? String(existing.amount) : "",
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    () => existing?.categoryId ?? defaultExpense?.id ?? null,
  );
  const [accountId, setAccountId] = useState<string | null>(
    () => existing?.accountId ?? accounts[0]?.id ?? null,
  );
  const [repeat, setRepeat] = useState(() => existing?.repeat ?? "monthly");
  const [nextDue, setNextDue] = useState(
    () => parseDateInput(existing?.nextDue) ?? defaultNextDue(),
  );
  const [reminderDays, setReminderDays] = useState(
    () => existing?.reminderDays ?? 1,
  );
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [accountPickerOpen, setAccountPickerOpen] = useState(false);
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [{ fetching: creating, error: createError }, createBill] =
    useMutation<{ createFinanceBill: FinanceBill }, BillVars>(
      CreateFinanceBillDocument,
    );
  const [{ fetching: updating, error: updateError }, updateBill] =
    useMutation<
      { updateFinanceBill: FinanceBill },
      BillVars & { id: string }
    >(UpdateFinanceBillDocument);
  const [{ fetching: deleting, error: deleteError }, deleteBill] =
    useMutation<{ deleteFinanceBill: boolean }, { id: string }>(
      DeleteFinanceBillDocument,
    );

  const busy = creating || updating || deleting;
  const canSave =
    Boolean(name.trim()) &&
    parseAmount(amount) > 0 &&
    Boolean(categoryId) &&
    Boolean(accountId) &&
    !busy;
  const mutationError = createError ?? updateError ?? deleteError;

  const selectedCategory: FinanceCategory | null =
    categories.find((category) => category.id === categoryId) ??
    existing?.category ??
    null;
  const selectedAccount: FinanceAccount | null =
    accounts.find((account) => account.id === accountId) ??
    existing?.account ??
    null;

  const handleSave = async () => {
    if (!canSave || !categoryId || !accountId) return;
    setLocalError(null);
    const vars: BillVars = {
      name: name.trim(),
      amount: parseAmount(amount),
      categoryId,
      accountId,
      repeat,
      nextDue: formatDateInput(nextDue),
      reminderDays,
    };

    if (isEditing && existing) {
      const result = await updateBill({ ...vars, id: existing.id });
      if (result.error || !result.data?.updateFinanceBill) {
        setLocalError(result.error?.message ?? "Could not update bill.");
        return;
      }
    } else {
      const result = await createBill(vars);
      if (result.error || !result.data?.createFinanceBill) {
        setLocalError(result.error?.message ?? "Could not create bill.");
        return;
      }
    }

    router.back();
  };

  const performDelete = async () => {
    if (!existing) return;
    const result = await deleteBill({ id: existing.id });
    if (result.error || !result.data?.deleteFinanceBill) {
      setLocalError(result.error?.message ?? "Could not delete bill.");
      return;
    }
    toast("Bill deleted");
    router.dismissTo("/(tabs)/profile/finance/bills" as any);
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert("Delete bill", "This bill will be removed.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: performDelete },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title={isEditing ? "Edit bill" : "New bill"}
        onSave={handleSave}
        onCancel={() => router.back()}
        isSaving={busy}
        disabled={!canSave}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {localError || mutationError ? (
          <Text className="text-danger text-caption mb-3">
            {localError ?? mutationError?.message}
          </Text>
        ) : null}
        {!accountId || !categoryId ? (
          <Text className="text-danger text-caption mb-3">
            Add an account and an expense category first.
          </Text>
        ) : null}

        <Input
          placeholder="Bill name"
          value={name}
          onChangeText={setName}
          textClassName="text-body"
          weight="semibold"
        />

        <View className="mt-3">
          <Input
            icon={Euro}
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={(value) => setAmount(formatAmountInput(value))}
            textClassName="text-body"
          />
        </View>

        <View className="mt-4">
          <Group>
            <Pressable
              onPress={() => setCategoryPickerOpen(true)}
              className="flex-row items-center justify-between active:opacity-60"
            >
              <View className="flex-row items-center gap-3">
                <FinanceIcon
                  name={selectedCategory?.icon ?? "more-horizontal"}
                  color={selectedCategory?.color ?? secondary}
                  containerSize={0}
                  size={20}
                />
                <Text className="text-body text-text-primary">Category</Text>
              </View>
              <View className="flex-row items-center gap-2">
                {selectedCategory ? (
                  <View
                    className="w-2.5 h-2.5 rounded-pill"
                    style={{ backgroundColor: selectedCategory.color }}
                  />
                ) : null}
                <Text className="text-body text-text-secondary">
                  {selectedCategory?.name ?? "Select"}
                </Text>
                <ChevronRight size={20} color={secondary} />
              </View>
            </Pressable>

            <Pressable
              onPress={() => setAccountPickerOpen(true)}
              className="flex-row items-center justify-between active:opacity-60"
            >
              <View className="flex-row items-center gap-3">
                <FinanceIcon
                  name={accountTypeIcon(selectedAccount?.type ?? "card")}
                  color={selectedAccount?.color ?? secondary}
                  containerSize={0}
                  size={20}
                />
                <Text className="text-body text-text-primary">Account</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Text className="text-body text-text-secondary">
                  {selectedAccount?.name ?? "Select"}
                </Text>
                <ChevronRight size={20} color={secondary} />
              </View>
            </Pressable>

            <Pressable
              onPress={() => setRepeatOpen(true)}
              className="flex-row items-center justify-between active:opacity-60"
            >
              <View className="flex-row items-center gap-3">
                <Repeat size={20} color={secondary} />
                <Text className="text-body text-text-primary">Repeat</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Text className="text-caption text-text-secondary">
                  {formatFinanceRepeat(repeat)}
                </Text>
                <ChevronRight size={20} color={secondary} />
              </View>
            </Pressable>

            <DateTimePicker
              date={nextDue}
              onDateChange={(date) => {
                if (date) setNextDue(date);
              }}
              label="Next due"
              noDateLabel="Today"
              icon={Calendar}
              dateOnly
            />
          </Group>
        </View>

        <View className="mt-4">
          <Group>
            <Pressable
              onPress={() => setReminderOpen(true)}
              className="flex-row items-center justify-between active:opacity-60"
            >
              <View className="flex-row items-center gap-3">
                <Bell size={20} color={secondary} />
                <Text className="text-body text-text-primary">Remind me</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Text className="text-caption text-text-secondary">
                  {billReminderLabel(reminderDays)}
                </Text>
                <ChevronRight size={20} color={secondary} />
              </View>
            </Pressable>
          </Group>
        </View>
        <Text className="text-caption text-text-secondary mt-2 px-1">
          The reminder shows up in your Today list.
        </Text>

        {isEditing ? (
          <Pressable
            onPress={confirmDelete}
            disabled={deleting}
            className={`mt-6 h-14 rounded-card bg-danger/10 flex-row items-center justify-center gap-2 active:opacity-70 ${
              deleting ? "opacity-50" : ""
            }`}
          >
            <Trash2 size={20} color={danger} />
            <Text weight="semibold" className="text-body text-danger">
              {deleting ? "Deleting..." : "Delete bill"}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <FinanceCategoryPicker
        visible={categoryPickerOpen}
        onClose={() => setCategoryPickerOpen(false)}
        categories={categories}
        type="expense"
        selectedId={categoryId}
        onSelect={(category) => setCategoryId(category.id)}
      />
      <FinanceAccountPicker
        visible={accountPickerOpen}
        onClose={() => setAccountPickerOpen(false)}
        accounts={accounts}
        selectedId={accountId}
        onSelect={(account) => setAccountId(account.id)}
      />

      <Popup
        visible={repeatOpen}
        onClose={() => setRepeatOpen(false)}
        title="Repeat"
      >
        {BILL_REPEATS.map((option, index) => {
          const selected = repeat === option;
          return (
            <View key={option}>
              <Pressable
                onPress={() => {
                  setRepeat(option);
                  setRepeatOpen(false);
                }}
                className="flex-row items-center justify-between py-4 active:opacity-60"
              >
                <Text
                  weight={selected ? "semibold" : "regular"}
                  className="text-body text-text-primary"
                >
                  {formatFinanceRepeat(option)}
                </Text>
                {selected ? <Check size={18} color={accent} /> : null}
              </Pressable>
              {index !== BILL_REPEATS.length - 1 ? (
                <View className="h-px" style={{ backgroundColor: border }} />
              ) : null}
            </View>
          );
        })}
      </Popup>

      <Popup
        visible={reminderOpen}
        onClose={() => setReminderOpen(false)}
        title="Remind me"
      >
        {REMINDER_OPTIONS.map((days, index) => {
          const selected = reminderDays === days;
          return (
            <View key={days}>
              <Pressable
                onPress={() => {
                  setReminderDays(days);
                  setReminderOpen(false);
                }}
                className="flex-row items-center justify-between py-4 active:opacity-60"
              >
                <Text
                  weight={selected ? "semibold" : "regular"}
                  className="text-body text-text-primary"
                >
                  {billReminderLabel(days)}
                </Text>
                {selected ? <Check size={18} color={accent} /> : null}
              </Pressable>
              {index !== REMINDER_OPTIONS.length - 1 ? (
                <View className="h-px" style={{ backgroundColor: border }} />
              ) : null}
            </View>
          );
        })}
      </Popup>
    </SafeAreaView>
  );
}
