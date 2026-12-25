import React from "react";
import { Pressable, View } from "react-native";
import {
  ArrowLeftRight,
  Banknote,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Check,
  CircleDollarSign,
  Coffee,
  CreditCard,
  Dumbbell,
  Gamepad2,
  Gift,
  Heart,
  HeartPulse,
  Home,
  Landmark,
  MoreHorizontal,
  Music,
  PiggyBank,
  Plane,
  Plus,
  Receipt,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Smartphone,
  Star,
  Ticket,
  TrendingUp,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react-native";

import Popup from "@/components/ui/Popup";
import Text from "@/components/ui/Text";
import {
  FinanceAccount,
  FinanceCategory,
  FinanceTransaction,
} from "@/api/finance";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import {
  accountTypeLabel,
  formatTransactionAmount,
  transactionSubtitle,
  transactionTitle,
} from "@/utils/finance";

const ICONS: Record<string, LucideIcon> = {
  home: Home,
  "shopping-cart": ShoppingCart,
  "shopping-basket": ShoppingBasket,
  "shopping-bag": ShoppingBag,
  utensils: Utensils,
  bus: Bus,
  car: Car,
  plane: Plane,
  ticket: Ticket,
  "heart-pulse": HeartPulse,
  heart: Heart,
  receipt: Receipt,
  "more-horizontal": MoreHorizontal,
  briefcase: Briefcase,
  gift: Gift,
  wallet: Wallet,
  "piggy-bank": PiggyBank,
  banknote: Banknote,
  "credit-card": CreditCard,
  landmark: Landmark,
  "arrow-left-right": ArrowLeftRight,
  "trending-up": TrendingUp,
  "circle-dollar-sign": CircleDollarSign,
  coffee: Coffee,
  dumbbell: Dumbbell,
  "book-open": BookOpen,
  music: Music,
  gamepad: Gamepad2,
  smartphone: Smartphone,
  star: Star,
};

export const FINANCE_ICON_KEYS = [
  "home",
  "shopping-cart",
  "utensils",
  "bus",
  "ticket",
  "heart-pulse",
  "receipt",
  "more-horizontal",
  "briefcase",
  "gift",
  "piggy-bank",
  "wallet",
  "banknote",
  "credit-card",
  "landmark",
  "coffee",
  "dumbbell",
  "shopping-bag",
  "car",
  "plane",
  "book-open",
  "music",
  "gamepad",
  "star",
];

export const ACCOUNT_COLORS = [
  "#6366F1",
  "#EC4899",
  "#10B981",
  "#F59E0B",
  "#06B6D4",
  "#8B5CF6",
];

export function accountTypeIcon(type: string): string {
  switch (type) {
    case "savings":
      return "piggy-bank";
    case "cash":
      return "banknote";
    case "credit":
      return "landmark";
    default:
      return "credit-card";
  }
}

export function FinanceIcon({
  name,
  color,
  size = 22,
  containerSize = 44,
}: {
  name: string;
  color: string;
  size?: number;
  containerSize?: number;
}) {
  const { isDark } = useTheme();
  const Icon = ICONS[name] ?? MoreHorizontal;
  if (containerSize <= 0) {
    return <Icon size={size} color={color} />;
  }
  return (
    <View
      className="items-center justify-center rounded-card"
      style={{
        width: containerSize,
        height: containerSize,
        backgroundColor: withOpacity(color, isDark ? 0.24 : 0.14),
      }}
    >
      <Icon size={size} color={color} />
    </View>
  );
}

export function FinanceSegmented<T extends string>({
  options,
  value,
  onChange,
  activeColor,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  activeColor?: string;
}) {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const secondary = getColor("textSecondary", isDark);
  return (
    <View className="flex-row bg-surface border border-border rounded-card p-1">
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            className="flex-1 h-9 rounded-chip items-center justify-center active:opacity-80"
            style={
              selected
                ? { backgroundColor: activeColor ?? accent }
                : undefined
            }
          >
            <Text
              weight={selected ? "semibold" : "regular"}
              className="text-body"
              style={{ color: selected ? "#FFFFFF" : secondary }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function FinanceCategoryPicker({
  visible,
  onClose,
  categories,
  type,
  selectedId,
  onSelect,
  onCreate,
  onEdit,
}: {
  visible: boolean;
  onClose: () => void;
  categories: FinanceCategory[];
  type: "expense" | "income";
  selectedId: string | null;
  onSelect: (category: FinanceCategory) => void;
  onCreate?: () => void;
  onEdit?: () => void;
}) {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const border = getColor("border", isDark);
  const list = categories.filter((category) => category.type === type);

  return (
    <Popup
      visible={visible}
      onClose={onClose}
      title="Category"
      actionLabel={onEdit ? "Edit" : undefined}
      onAction={
        onEdit
          ? () => {
              onClose();
              onEdit();
            }
          : undefined
      }
    >
      <View className="flex-row flex-wrap justify-between">
        {list.map((category) => {
          const selected = category.id === selectedId;
          return (
            <Pressable
              key={category.id}
              onPress={() => {
                onSelect(category);
                onClose();
              }}
              className="w-[23%] items-center mb-4 active:opacity-70"
            >
              <View
                className="w-14 h-14 rounded-card items-center justify-center"
                style={{
                  backgroundColor: withOpacity(
                    category.color,
                    isDark ? 0.24 : 0.14,
                  ),
                  borderWidth: selected ? 2 : 0,
                  borderColor: category.color,
                }}
              >
                <FinanceIcon
                  name={category.icon}
                  color={category.color}
                  containerSize={0}
                  size={24}
                />
              </View>
              <Text
                className="text-caption text-text-primary text-center mt-1.5"
                weight={selected ? "semibold" : "regular"}
                numberOfLines={2}
              >
                {category.name}
              </Text>
            </Pressable>
          );
        })}
        {onCreate ? (
          <Pressable
            onPress={() => {
              onClose();
              onCreate();
            }}
            className="w-[23%] items-center mb-4 active:opacity-70"
          >
            <View
              className="w-14 h-14 rounded-card items-center justify-center"
              style={{
                borderWidth: 2,
                borderStyle: "dashed",
                borderColor: border,
              }}
            >
              <Plus size={24} color={secondary} />
            </View>
            <Text className="text-caption text-text-secondary mt-1.5">
              New
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Popup>
  );
}

export function FinanceAccountPicker({
  visible,
  onClose,
  accounts,
  selectedId,
  onSelect,
  onCreate,
}: {
  visible: boolean;
  onClose: () => void;
  accounts: FinanceAccount[];
  selectedId: string | null;
  onSelect: (account: FinanceAccount) => void;
  onCreate?: () => void;
}) {
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  return (
    <Popup
      visible={visible}
      onClose={onClose}
      title="Account"
      actionLabel={onCreate ? "New" : undefined}
      onAction={
        onCreate
          ? () => {
              onClose();
              onCreate();
            }
          : undefined
      }
    >
      {accounts.length === 0 ? (
        <Text className="text-body text-text-secondary py-4">
          No accounts yet.
        </Text>
      ) : (
        accounts.map((account, index) => {
          const selected = account.id === selectedId;
          return (
            <View key={account.id}>
              <Pressable
                onPress={() => {
                  onSelect(account);
                  onClose();
                }}
                className="flex-row items-center gap-3 py-3 active:opacity-60"
              >
                <FinanceIcon
                  name={accountTypeIcon(account.type)}
                  color={account.color}
                />
                <View className="flex-1">
                  <Text className="text-body text-text-primary">
                    {account.name}
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {accountTypeLabel(account.type)}
                  </Text>
                </View>
                {selected ? <Check size={20} color={accent} /> : null}
              </Pressable>
              {index !== accounts.length - 1 ? (
                <View className="h-px bg-border ml-14" />
              ) : null}
            </View>
          );
        })
      )}
    </Popup>
  );
}

export function FinanceProgressBar({
  progress,
  color,
}: {
  progress: number;
  color: string;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <View className="h-2 rounded-pill bg-border overflow-hidden">
      <View
        className="h-full rounded-pill"
        style={{ width: `${clamped * 100}%`, backgroundColor: color }}
      />
    </View>
  );
}

export function FinanceTransactionRow({
  transaction,
  subtitleMode = "transactions",
  onPress,
  divider = false,
}: {
  transaction: FinanceTransaction;
  subtitleMode?: "transactions" | "account";
  onPress?: () => void;
  divider?: boolean;
}) {
  const { isDark } = useTheme();
  const success = getColor("success", isDark);
  const accent = getColor("accent", isDark);
  const secondary = getColor("textSecondary", isDark);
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
      : transaction.type === "transfer"
        ? secondary
        : getColor("textPrimary", isDark);

  const content = (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className="flex-row items-center gap-3 px-4 py-3 active:opacity-60"
    >
      <FinanceIcon name={iconName} color={iconColor} />
      <View className="flex-1">
        <Text
          weight="medium"
          className="text-body text-text-primary"
          numberOfLines={1}
        >
          {transactionTitle(transaction)}
        </Text>
        <Text
          className="text-caption text-text-secondary mt-0.5"
          numberOfLines={1}
        >
          {transactionSubtitle(transaction, subtitleMode)}
        </Text>
      </View>
      <Text
        weight="semibold"
        className="text-body text-right"
        style={{ color: amountColor }}
      >
        {formatTransactionAmount(transaction)}
      </Text>
    </Pressable>
  );

  if (!divider) return content;
  return (
    <>
      {content}
      <View className="h-px bg-border ml-15" />
    </>
  );
}
