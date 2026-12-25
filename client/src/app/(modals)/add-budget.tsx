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
  Calendar,
  ChevronRight,
  Euro,
  Repeat,
  Trash2,
} from "lucide-react-native";

import {
  Group,
  Input,
  ModalHeader,
  Text,
  Switch,
  toast,
} from "@/components";
import {
  CreateFinanceBudgetDocument,
  DeleteFinanceBudgetDocument,
  FinanceAllData,
  FinanceBudget,
  FinanceCategory,
  FinanceDataQuery,
  FinancePeriod,
  UpdateFinanceBudgetDocument,
} from "@/api/finance";
import {
  FinanceCategoryPicker,
  FinanceIcon,
  FinanceSegmented,
} from "@/components/finance/FinanceUI";
import DateTimePicker from "@/components/selectors/DateTimePicker";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  defaultCategory,
  formatAmountInput,
  formatDateInput,
  parseAmount,
  parseDateInput,
} from "@/utils/finance";

type BudgetVars = {
  categoryId: string;
  limitAmount: number;
  period: FinancePeriod;
  alertThreshold: number;
  carryOver: boolean;
  startsOn: string;
};

type BudgetParams = { id?: string };

export default function AddBudget() {
  const { id } = useLocalSearchParams<BudgetParams>();
  const isEditing = Boolean(id);
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);

  const [{ data, fetching, error }] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });

  const existing =
    isEditing && id
      ? (data?.financeBudgets ?? []).find((budget) => budget.id === id) ?? null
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
        <ModalHeader title="Edit budget" onCancel={() => router.back()} />
        <View className="flex-1 items-center justify-center px-4">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Budget not found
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
    <BudgetForm
      key={existing?.id ?? "new"}
      data={data}
      existing={existing}
    />
  );
}

function BudgetForm({
  data,
  existing,
}: {
  data: FinanceAllData;
  existing: FinanceBudget | null;
}) {
  const isEditing = Boolean(existing);
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const danger = getColor("danger", isDark);

  const categories = data.financeCategories ?? [];
  const defaultExpense = defaultCategory(categories, "expense");

  const [categoryId, setCategoryId] = useState<string | null>(
    () => existing?.categoryId ?? defaultExpense?.id ?? null,
  );
  const [limitAmount, setLimitAmount] = useState(() =>
    existing ? String(existing.limitAmount) : "",
  );
  const [period, setPeriod] = useState<FinancePeriod>(
    () => existing?.period ?? "monthly",
  );
  const [alertThreshold, setAlertThreshold] = useState(
    () => existing?.alertThreshold ?? 85,
  );
  const [carryOver, setCarryOver] = useState(
    () => existing?.carryOver ?? false,
  );
  const [startsOn, setStartsOn] = useState(
    () => parseDateInput(existing?.startsOn) ?? new Date(),
  );
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [{ fetching: creating, error: createError }, createBudget] =
    useMutation<{ createFinanceBudget: FinanceBudget }, BudgetVars>(
      CreateFinanceBudgetDocument,
    );
  const [{ fetching: updating, error: updateError }, updateBudget] =
    useMutation<
      { updateFinanceBudget: FinanceBudget },
      BudgetVars & { id: string }
    >(UpdateFinanceBudgetDocument);
  const [{ fetching: deleting, error: deleteError }, deleteBudget] =
    useMutation<{ deleteFinanceBudget: boolean }, { id: string }>(
      DeleteFinanceBudgetDocument,
    );

  const busy = creating || updating || deleting;
  const canSave =
    Boolean(categoryId) && parseAmount(limitAmount) > 0 && !busy;
  const mutationError = createError ?? updateError ?? deleteError;

  const selectedCategory: FinanceCategory | null =
    categories.find((category) => category.id === categoryId) ??
    existing?.category ??
    null;

  const handleSave = async () => {
    if (!canSave || !categoryId) return;
    setLocalError(null);
    const vars: BudgetVars = {
      categoryId,
      limitAmount: parseAmount(limitAmount),
      period,
      alertThreshold,
      carryOver,
      startsOn: formatDateInput(startsOn),
    };

    if (isEditing && existing) {
      const result = await updateBudget({ ...vars, id: existing.id });
      if (result.error || !result.data?.updateFinanceBudget) {
        setLocalError(result.error?.message ?? "Could not update budget.");
        return;
      }
    } else {
      const result = await createBudget(vars);
      if (result.error || !result.data?.createFinanceBudget) {
        setLocalError(result.error?.message ?? "Could not create budget.");
        return;
      }
    }

    router.back();
  };

  const performDelete = async () => {
    if (!existing) return;
    const result = await deleteBudget({ id: existing.id });
    if (result.error || !result.data?.deleteFinanceBudget) {
      setLocalError(result.error?.message ?? "Could not delete budget.");
      return;
    }
    toast("Budget deleted");
    router.dismissTo("/(tabs)/profile/finance/budgets" as any);
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert("Delete budget", "This budget will be removed.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: performDelete },
    ]);
  };

  const thresholds = [70, 85, 100];

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title={isEditing ? "Edit budget" : "New budget"}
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

        <Pressable
          onPress={() => setCategoryPickerOpen(true)}
          className="h-14 rounded-card border border-border bg-surface px-4 flex-row items-center gap-3 active:opacity-70"
        >
          <FinanceIcon
            name={selectedCategory?.icon ?? "more-horizontal"}
            color={selectedCategory?.color ?? secondary}
            containerSize={0}
            size={20}
          />
          <Text className="flex-1 text-body text-text-primary">Category</Text>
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
        </Pressable>

        <Text className="text-caption text-text-secondary mt-5 mb-2">
          Monthly limit
        </Text>
        <Input
          icon={Euro}
          placeholder="0.00"
          keyboardType="decimal-pad"
          value={limitAmount}
          onChangeText={(value) => setLimitAmount(formatAmountInput(value))}
          textClassName="text-body"
        />

        <Text className="text-caption text-text-secondary mt-5 mb-2">
          Repeats
        </Text>
        <FinanceSegmented<FinancePeriod>
          options={[
            { id: "weekly", label: "Weekly" },
            { id: "monthly", label: "Monthly" },
            { id: "yearly", label: "Yearly" },
          ]}
          value={period}
          onChange={setPeriod}
        />

        <Text className="text-caption text-text-secondary mt-5 mb-2">
          Alert me at
        </Text>
        <View className="flex-row gap-2">
          {thresholds.map((threshold) => {
            const selected = alertThreshold === threshold;
            return (
              <Pressable
                key={threshold}
                onPress={() => setAlertThreshold(threshold)}
                className={`h-9 px-4 rounded-chip border items-center justify-center active:opacity-70 ${
                  selected
                    ? "bg-accent border-accent"
                    : "bg-surface border-border"
                }`}
              >
                <Text
                  weight="semibold"
                  className={`text-caption ${
                    selected ? "text-on-accent" : "text-text-primary"
                  }`}
                >
                  {threshold}%
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="mt-5">
          <Group>
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-row items-center gap-3 flex-1">
                <Repeat size={20} color={secondary} />
                <Text className="text-body text-text-primary flex-1">
                  Carry over what is left
                </Text>
              </View>
              <Switch value={carryOver} onValueChange={setCarryOver} />
            </View>
            <DateTimePicker
              date={startsOn}
              onDateChange={(date) => {
                if (date) setStartsOn(date);
              }}
              label="Starts"
              noDateLabel="Today"
              icon={Calendar}
              dateOnly
            />
          </Group>
        </View>

        <Text className="text-caption text-text-secondary mt-2 px-1">
          With carry over on, unused money is added to next month.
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
              {deleting ? "Deleting..." : "Delete budget"}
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
        onCreate={() => router.push("/(modals)/add-category?type=expense" as any)}
      />
    </SafeAreaView>
  );
}
