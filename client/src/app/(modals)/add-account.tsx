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
  Check,
  ChevronRight,
  Euro,
  Globe,
  Trash2,
} from "lucide-react-native";

import {
  Group,
  Input,
  ModalHeader,
  Popup,
  Switch,
  Text,
  toast,
} from "@/components";
import {
  CreateFinanceAccountDocument,
  DeleteFinanceAccountDocument,
  FinanceAccount,
  FinanceAccountQuery,
  FinanceAccountType,
  UpdateFinanceAccountDocument,
} from "@/api/finance";
import {
  ACCOUNT_COLORS,
  FinanceIcon,
  accountTypeIcon,
} from "@/components/finance/FinanceUI";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import { formatAmountInput, parseAmount } from "@/utils/finance";

const ACCOUNT_TYPES: { id: FinanceAccountType; label: string }[] = [
  { id: "card", label: "Card" },
  { id: "savings", label: "Savings" },
  { id: "cash", label: "Cash" },
  { id: "credit", label: "Credit" },
];

const CURRENCIES = [
  { code: "EUR", label: "Euro (EUR)" },
  { code: "USD", label: "US Dollar (USD)" },
  { code: "GBP", label: "British Pound (GBP)" },
  { code: "CAD", label: "Canadian Dollar (CAD)" },
  { code: "AUD", label: "Australian Dollar (AUD)" },
  { code: "CHF", label: "Swiss Franc (CHF)" },
  { code: "JPY", label: "Japanese Yen (JPY)" },
];

type AccountVars = {
  name: string;
  type: FinanceAccountType;
  startingBalance: number;
  color: string;
  currency: string;
  includeInTotal: boolean;
};

type AccountParams = { id?: string; type?: string };

export default function AddAccount() {
  const { id } = useLocalSearchParams<AccountParams>();
  const isEditing = Boolean(id);
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);

  const [{ data, fetching, error }] = useQuery<{
    financeAccount: FinanceAccount | null;
  }>({
    query: FinanceAccountQuery,
    variables: { id },
    pause: !id,
    requestPolicy: "network-only",
  });

  const existing = data?.financeAccount ?? null;

  if (isEditing && fetching && !existing) {
    return (
      <SafeAreaView className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator color={accent} />
      </SafeAreaView>
    );
  }

  if (isEditing && !fetching && !existing) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader title="Edit account" onCancel={() => router.back()} />
        <View className="flex-1 items-center justify-center px-4">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Account not found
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

  return <AccountForm key={existing?.id ?? "new"} existing={existing} />;
}

function AccountForm({ existing }: { existing: FinanceAccount | null }) {
  const isEditing = Boolean(existing);
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const secondary = getColor("textSecondary", isDark);
  const border = getColor("border", isDark);
  const danger = getColor("danger", isDark);

  const [name, setName] = useState(() => existing?.name ?? "");
  const [type, setType] = useState<FinanceAccountType>(
    () => existing?.type ?? "card",
  );
  const [startingBalance, setStartingBalance] = useState(() =>
    existing ? String(existing.startingBalance) : "",
  );
  const [color, setColor] = useState(() => existing?.color ?? ACCOUNT_COLORS[0]);
  const [currency, setCurrency] = useState(() => existing?.currency ?? "EUR");
  const [includeInTotal, setIncludeInTotal] = useState(
    () => existing?.includeInTotal ?? true,
  );
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [{ fetching: creating, error: createError }, createAccount] =
    useMutation<{ createFinanceAccount: FinanceAccount }, AccountVars>(
      CreateFinanceAccountDocument,
    );
  const [{ fetching: updating, error: updateError }, updateAccount] =
    useMutation<
      { updateFinanceAccount: FinanceAccount },
      AccountVars & { id: string }
    >(UpdateFinanceAccountDocument);
  const [{ fetching: deleting, error: deleteError }, deleteAccount] =
    useMutation<{ deleteFinanceAccount: boolean }, { id: string }>(
      DeleteFinanceAccountDocument,
    );

  const busy = creating || updating || deleting;
  const canSave = Boolean(name.trim()) && !busy;
  const mutationError = createError ?? updateError ?? deleteError;

  const handleSave = async () => {
    if (!canSave) return;
    setLocalError(null);
    const vars: AccountVars = {
      name: name.trim(),
      type,
      startingBalance: parseAmount(startingBalance),
      color,
      currency,
      includeInTotal,
    };

    if (isEditing && existing) {
      const result = await updateAccount({ ...vars, id: existing.id });
      if (result.error || !result.data?.updateFinanceAccount) {
        setLocalError(result.error?.message ?? "Could not update account.");
        return;
      }
    } else {
      const result = await createAccount(vars);
      if (result.error || !result.data?.createFinanceAccount) {
        setLocalError(result.error?.message ?? "Could not create account.");
        return;
      }
    }

    router.back();
  };

  const performDelete = async () => {
    if (!existing) return;
    const result = await deleteAccount({ id: existing.id });
    if (result.error || !result.data?.deleteFinanceAccount) {
      setLocalError(result.error?.message ?? "Could not delete account.");
      return;
    }
    toast("Account deleted");
    router.dismissTo("/(tabs)/profile/finance/accounts" as any);
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert(
      "Delete account",
      "Transactions must be deleted or moved first. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: performDelete },
      ],
    );
  };

  const currencyLabel =
    CURRENCIES.find((item) => item.code === currency)?.label ?? currency;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ModalHeader
        title={isEditing ? "Edit account" : "New account"}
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

        <Input
          placeholder="Account name"
          value={name}
          onChangeText={setName}
          textClassName="text-body"
          weight="semibold"
        />

        <Text className="text-caption text-text-secondary mt-5 mb-2">
          Type
        </Text>
        <View className="flex-row gap-2">
          {ACCOUNT_TYPES.map((option) => {
            const selected = type === option.id;
            return (
              <Pressable
                key={option.id}
                onPress={() => setType(option.id)}
                className={`flex-1 h-11 rounded-card border flex-row items-center justify-center gap-1.5 active:opacity-70 ${
                  selected ? "bg-accent border-accent" : "bg-surface border-border"
                }`}
              >
                <FinanceIcon
                  name={accountTypeIcon(option.id)}
                  color={selected ? "#FFFFFF" : secondary}
                  containerSize={0}
                  size={16}
                />
                <Text
                  weight={selected ? "semibold" : "regular"}
                  className="text-caption"
                  style={{ color: selected ? "#FFFFFF" : secondary }}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text className="text-caption text-text-secondary mt-5 mb-2">
          Starting balance
        </Text>
        <Input
          icon={Euro}
          placeholder="0.00"
          keyboardType="decimal-pad"
          value={startingBalance}
          onChangeText={(value) => setStartingBalance(formatAmountInput(value))}
          textClassName="text-body"
        />

        <Text className="text-caption text-text-secondary mt-5 mb-2">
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

        <View className="mt-5">
          <Group>
            <Pressable
              onPress={() => setCurrencyOpen(true)}
              className="flex-row items-center justify-between active:opacity-60"
            >
              <View className="flex-row items-center gap-3">
                <Globe size={20} color={secondary} />
                <Text className="text-body text-text-primary">Currency</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Text className="text-caption text-text-secondary">
                  {currencyLabel}
                </Text>
                <ChevronRight size={20} color={secondary} />
              </View>
            </Pressable>
            <View className="flex-row items-center justify-between">
              <Text className="text-body text-text-primary flex-1 mr-3">
                Count in total balance
              </Text>
              <Switch
                value={includeInTotal}
                onValueChange={setIncludeInTotal}
              />
            </View>
          </Group>
        </View>

        <View className="mt-5 flex-row items-center gap-3">
          <View
            className="w-10 h-10 rounded-card items-center justify-center"
            style={{ backgroundColor: withOpacity(color, 0.18) }}
          >
            <FinanceIcon
              name={accountTypeIcon(type)}
              color={color}
              containerSize={0}
              size={22}
            />
          </View>
          <View className="flex-1">
            <Text weight="semibold" className="text-body text-text-primary">
              {name.trim() || "Account name"}
            </Text>
            <Text className="text-caption text-text-secondary">
              {CURRENCIES.find((item) => item.code === currency)?.label ??
                currency}
            </Text>
          </View>
        </View>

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
              {deleting ? "Deleting..." : "Delete account"}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <Popup
        visible={currencyOpen}
        onClose={() => setCurrencyOpen(false)}
        title="Currency"
      >
        <View>
          {CURRENCIES.map((item, index) => {
            const selected = item.code === currency;
            return (
              <View key={item.code}>
                <Pressable
                  onPress={() => {
                    setCurrency(item.code);
                    setCurrencyOpen(false);
                  }}
                  className="flex-row items-center justify-between py-4 active:opacity-60"
                >
                  <Text
                    weight={selected ? "semibold" : "regular"}
                    className="text-body text-text-primary"
                  >
                    {item.label}
                  </Text>
                  {selected ? <Check size={18} color={accent} /> : null}
                </Pressable>
                {index !== CURRENCIES.length - 1 ? (
                  <View className="h-px" style={{ backgroundColor: border }} />
                ) : null}
              </View>
            );
          })}
        </View>
      </Popup>
    </SafeAreaView>
  );
}
