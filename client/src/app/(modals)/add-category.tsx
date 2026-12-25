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
import { Trash2 } from "lucide-react-native";

import { Input, ModalHeader, Text, toast } from "@/components";
import {
  CreateFinanceCategoryDocument,
  DeleteFinanceCategoryDocument,
  FinanceAllData,
  FinanceCategory,
  FinanceCategoryType,
  FinanceDataQuery,
  UpdateFinanceCategoryDocument,
} from "@/api/finance";
import {
  ACCOUNT_COLORS,
  FINANCE_ICON_KEYS,
  FinanceIcon,
  FinanceSegmented,
} from "@/components/finance/FinanceUI";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";

type CategoryVars = {
  name: string;
  type: FinanceCategoryType;
  icon: string;
  color: string;
};

type CategoryParams = { id?: string; type?: string };

export default function AddCategory() {
  const { id, type } = useLocalSearchParams<CategoryParams>();
  const isEditing = Boolean(id);
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);

  const [{ data, fetching, error }] = useQuery<FinanceAllData>({
    query: FinanceDataQuery,
    requestPolicy: "network-only",
  });

  const existing =
    isEditing && id
      ? (data?.financeCategories ?? []).find(
          (category) => category.id === id,
        ) ?? null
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
        <ModalHeader title="Edit category" onCancel={() => router.back()} />
        <View className="flex-1 items-center justify-center px-4">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Category not found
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

  return (
    <CategoryForm
      key={existing?.id ?? "new"}
      existing={existing}
      initialType={type === "income" ? "income" : "expense"}
    />
  );
}

function CategoryForm({
  existing,
  initialType,
}: {
  existing: FinanceCategory | null;
  initialType: FinanceCategoryType;
}) {
  const isEditing = Boolean(existing);
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const border = getColor("border", isDark);
  const danger = getColor("danger", isDark);

  const [name, setName] = useState(() => existing?.name ?? "");
  const [type, setType] = useState<FinanceCategoryType>(
    () => existing?.type ?? initialType,
  );
  const [icon, setIcon] = useState(
    () => existing?.icon ?? "more-horizontal",
  );
  const [color, setColor] = useState(
    () => existing?.color ?? ACCOUNT_COLORS[0],
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const [{ fetching: creating, error: createError }, createCategory] =
    useMutation<{ createFinanceCategory: FinanceCategory }, CategoryVars>(
      CreateFinanceCategoryDocument,
    );
  const [{ fetching: updating, error: updateError }, updateCategory] =
    useMutation<
      { updateFinanceCategory: FinanceCategory },
      CategoryVars & { id: string }
    >(UpdateFinanceCategoryDocument);
  const [{ fetching: deleting, error: deleteError }, deleteCategory] =
    useMutation<{ deleteFinanceCategory: boolean }, { id: string }>(
      DeleteFinanceCategoryDocument,
    );

  const busy = creating || updating || deleting;
  const canSave = Boolean(name.trim()) && !busy;
  const mutationError = createError ?? updateError ?? deleteError;
  const canDelete =
    Boolean(existing) && existing?.name.toLowerCase() !== "other";

  const handleSave = async () => {
    if (!canSave) return;
    setLocalError(null);
    const vars: CategoryVars = {
      name: name.trim(),
      type,
      icon,
      color,
    };

    if (isEditing && existing) {
      const result = await updateCategory({ ...vars, id: existing.id });
      if (result.error || !result.data?.updateFinanceCategory) {
        setLocalError(result.error?.message ?? "Could not update category.");
        return;
      }
    } else {
      const result = await createCategory(vars);
      if (result.error || !result.data?.createFinanceCategory) {
        setLocalError(result.error?.message ?? "Could not create category.");
        return;
      }
    }

    router.back();
  };

  const performDelete = async () => {
    if (!existing) return;
    const result = await deleteCategory({ id: existing.id });
    if (result.error || !result.data?.deleteFinanceCategory) {
      setLocalError(result.error?.message ?? "Could not delete category.");
      return;
    }
    toast("Category deleted");
    router.dismissTo("/(tabs)/profile/finance/categories" as any);
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert(
      "Delete category",
      "Transactions and bills using this category will move to Other.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: performDelete },
      ],
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title={isEditing ? "Edit category" : "New category"}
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

        <View className="flex-row items-center gap-3 mb-4">
          <View
            className="w-14 h-14 rounded-card items-center justify-center"
            style={{ backgroundColor: withOpacity(color, 0.18) }}
          >
            <FinanceIcon name={icon} color={color} containerSize={0} size={26} />
          </View>
          <View className="flex-1">
            <Text weight="semibold" className="text-h3 text-text-primary">
              {name.trim() || "Category name"}
            </Text>
            <Text className="text-caption text-text-secondary">
              {type === "income" ? "Income" : "Expense"}
            </Text>
          </View>
        </View>

        <Input
          placeholder="Category name"
          value={name}
          onChangeText={setName}
          textClassName="text-body"
          weight="semibold"
        />

        <Text className="text-caption text-text-secondary mt-5 mb-2">
          Type
        </Text>
        <FinanceSegmented<FinanceCategoryType>
          options={[
            { id: "expense", label: "Expense" },
            { id: "income", label: "Income" },
          ]}
          value={type}
          onChange={setType}
        />

        <Text className="text-caption text-text-secondary mt-5 mb-2">
          Icon
        </Text>
        <View className="flex-row flex-wrap justify-between">
          {FINANCE_ICON_KEYS.map((option) => {
            const selected = icon === option;
            return (
              <Pressable
                key={option}
                onPress={() => setIcon(option)}
                className="w-[15%] aspect-square items-center justify-center rounded-card border mb-2 active:opacity-70"
                style={{
                  backgroundColor: selected
                    ? withOpacity(color, 0.18)
                    : undefined,
                  borderColor: selected ? color : border,
                }}
              >
                <FinanceIcon
                  name={option}
                  color={selected ? color : secondary}
                  containerSize={0}
                  size={22}
                />
              </Pressable>
            );
          })}
        </View>

        <Text className="text-caption text-text-secondary mt-4 mb-2">
          Color
        </Text>
        <View className="flex-row justify-between items-center">
          {ACCOUNT_COLORS.map((hex) => {
            const selected = color.toUpperCase() === hex.toUpperCase();
            return (
              <Pressable
                key={hex}
                onPress={() => setColor(hex)}
                className="w-10 h-10 items-center justify-center rounded-pill active:opacity-70"
                style={
                  selected
                    ? { borderWidth: 2, borderColor: hex, padding: 3 }
                    : undefined
                }
              >
                <View
                  className="w-7 h-7 rounded-pill"
                  style={{ backgroundColor: hex }}
                />
              </Pressable>
            );
          })}
        </View>

        {isEditing ? (
          canDelete ? (
            <Pressable
              onPress={confirmDelete}
              disabled={deleting}
              className={`mt-8 h-14 rounded-card bg-danger/10 flex-row items-center justify-center gap-2 active:opacity-70 ${
                deleting ? "opacity-50" : ""
              }`}
            >
              <Trash2 size={20} color={danger} />
              <Text weight="semibold" className="text-body text-danger">
                {deleting ? "Deleting..." : "Delete category"}
              </Text>
            </Pressable>
          ) : (
            <Text className="text-caption text-text-secondary mt-8 text-center">
              The Other category cannot be deleted.
            </Text>
          )
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
