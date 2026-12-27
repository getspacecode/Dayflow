import { ReactNode } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Calendar,
  Check,
  FileText,
  Folder,
  ListChecks,
  Repeat,
  Target,
  Wallet,
  Tag,
  Bell,
  Clock,
} from "lucide-react-native";
import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import { getColor, withOpacity } from "@/data/colors";
import { useTheme } from "@/context/ThemeContext";
import { typeLabel, relativeTime } from "@/vcs/format";
import type { Change } from "@/vcs/core/types";

const TYPE_ICONS: Record<string, any> = {
  tasks: ListChecks,
  events: Calendar,
  reminders: Bell,
  habits: Repeat,
  goals: Target,
  notes: FileText,
  projects: Folder,
  areas: Folder,
  tags: Tag,
  finance_accounts: Wallet,
  finance_categories: Tag,
  finance_transactions: Wallet,
  finance_budgets: Wallet,
  finance_bills: Wallet,
};

const TYPE_COLORS: Record<string, string> = {
  tasks: "#8B5CF6",
  events: "#10B981",
  reminders: "#F59E0B",
  habits: "#EC4899",
  goals: "#6366F1",
  notes: "#06B6D4",
  projects: "#6366F1",
  areas: "#8B5CF6",
  tags: "#10B981",
  finance_accounts: "#F59E0B",
};

export function Screen({
  title,
  children,
  back = true,
  right,
  scroll = true,
  onBack,
}: {
  title?: string;
  children: ReactNode;
  back?: boolean;
  right?: ReactNode;
  scroll?: boolean;
  onBack?: () => void;
}) {
  const content = (
    <View className="flex-1 px-4 pb-8">
      {title ? <Header title={title} back={back} right={right} onBack={onBack} /> : null}
      {children}
    </View>
  );
  return (
    <SafeAreaView className="flex-1 bg-bg">
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

export function Card({
  children,
  className = "",
  onPress,
}: {
  children: ReactNode;
  className?: string;
  onPress?: () => void;
}) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        className={`bg-surface border border-border rounded-card active:opacity-70 ${className}`}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View className={`bg-surface border border-border rounded-card ${className}`}>
      {children}
    </View>
  );
}

export function Button({
  label,
  onPress,
  icon,
  variant = "primary",
  disabled = false,
  loading = false,
  className = "",
}: {
  label: string;
  onPress: () => void | Promise<void>;
  icon?: ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}) {
  const { isDark } = useTheme();
  const primary = getColor("textPrimary", isDark);
  const danger = getColor("danger", isDark);
  const bg =
    variant === "primary"
      ? "bg-accent border border-accent"
      : variant === "danger"
        ? "border"
        : variant === "secondary"
          ? "bg-surface border border-border"
          : "border border-transparent";
  const text =
    variant === "primary"
      ? "text-on-accent"
      : variant === "danger"
        ? "text-danger"
        : "text-text-primary";
  return (
    <Pressable
      onPress={() => void onPress()}
      disabled={disabled || loading}
      className={`h-14 rounded-card flex-row items-center justify-center gap-2 active:opacity-70 ${bg} ${
        disabled || loading ? "opacity-50" : ""
      } ${className}`}
      style={variant === "danger" ? { borderColor: withOpacity(danger, 0.25), backgroundColor: withOpacity(danger, 0.1) } : undefined}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#FFFFFF" : primary} />
      ) : (
        <>
          {icon}
          <Text weight="semibold" className={`text-body ${text}`}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function StatusBadge({ status }: { status: "A" | "M" | "D" }) {
  const color = status === "A" ? "#10B981" : status === "M" ? "#F59E0B" : "#EF4444";
  return (
    <View
      className="w-7 h-7 rounded-chip items-center justify-center"
      style={{ backgroundColor: withOpacity(color, 0.14) }}
    >
      <Text weight="bold" className="text-caption" style={{ color }}>
        {status}
      </Text>
    </View>
  );
}

export function ChangeIcon({ type }: { type: string }) {
  const Icon = TYPE_ICONS[type] ?? FileText;
  const color = TYPE_COLORS[type] ?? "#6366F1";
  return (
    <View
      className="w-12 h-12 rounded-card items-center justify-center"
      style={{ backgroundColor: withOpacity(color, 0.14) }}
    >
      <Icon size={24} color={color} />
    </View>
  );
}

export function Checkbox({
  checked,
  onPress,
}: {
  checked: boolean;
  onPress?: () => void;
}) {
  const { isDark } = useTheme();
  const border = getColor("textSecondary", isDark);
  return (
    <Pressable onPress={onPress} hitSlop={8} className="active:opacity-60">
      {checked ? (
        <View className="w-7 h-7 rounded-pill bg-accent items-center justify-center">
          <Check size={16} color="#FFFFFF" />
        </View>
      ) : (
        <View
          className="w-7 h-7 rounded-pill border-2 items-center justify-center"
          style={{ borderColor: border }}
        />
      )}
    </Pressable>
  );
}

export function ChangeRow({
  change,
  selected,
  onToggle,
  onPress,
}: {
  change: Change;
  selected?: boolean;
  onToggle?: () => void;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress ?? onToggle}
      className="flex-row items-center gap-3 py-3 active:opacity-70"
    >
      {onToggle !== undefined ? (
        <Checkbox checked={Boolean(selected)} onPress={onToggle} />
      ) : null}
      <ChangeIcon type={change.type} />
      <View className="flex-1">
        <Text
          weight="semibold"
          className={`text-body ${
            change.status === "D" ? "text-text-secondary line-through" : "text-text-primary"
          }`}
          numberOfLines={1}
        >
          {change.title}
        </Text>
        <Text className="text-caption text-text-secondary mt-0.5">
          {typeLabel(change.type)} ·{" "}
          {change.status === "A"
            ? "new"
            : change.status === "D"
              ? "deleted"
              : `edited ${relativeTime(change.updatedAt)}`}
        </Text>
      </View>
      <StatusBadge status={change.status} />
    </Pressable>
  );
}

export function IconTile({
  icon,
  label,
  onPress,
  badge,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  badge?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-1 min-w-[72px] bg-surface border border-border rounded-card py-4 px-2 items-center gap-2 active:opacity-70"
    >
      <View className="relative">
        {icon}
        {badge ? (
          <View className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-pill bg-accent items-center justify-center">
            <Text className="text-micro text-on-accent" weight="semibold">
              {badge > 99 ? "99+" : badge}
            </Text>
          </View>
        ) : null}
      </View>
      <Text weight="semibold" className="text-caption text-text-primary text-center">
        {label}
      </Text>
    </Pressable>
  );
}

export function Dialog({
  visible,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  loading = false,
  onCancel,
  onConfirm,
  children,
}: {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  children?: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        onPress={onCancel}
        className="flex-1 bg-overlay items-center justify-center px-6"
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          className="w-full bg-surface rounded-sheet p-6"
        >
          <Text weight="semibold" className="text-h1 text-text-primary text-center">
            {title}
          </Text>
          {message ? (
            <Text className="text-body text-text-secondary text-center mt-2">
              {message}
            </Text>
          ) : null}
          {children ? <View className="mt-4">{children}</View> : null}
          <View className="flex-row gap-3 mt-6">
            <Pressable
              onPress={onCancel}
              className="flex-1 h-12 rounded-card border border-border items-center justify-center active:opacity-70"
            >
              <Text weight="semibold" className="text-body text-text-primary">
                {cancelLabel}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void onConfirm()}
              disabled={loading}
              className={`flex-1 h-12 rounded-card items-center justify-center active:opacity-70 ${
                danger ? "bg-danger" : "bg-accent"
              }`}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text weight="semibold" className="text-body text-on-accent">
                  {confirmLabel}
                </Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function EmptyState({
  title,
  message,
  icon,
}: {
  title: string;
  message?: string;
  icon?: ReactNode;
}) {
  return (
    <View className="items-center py-12 px-4">
      {icon ?? <Clock size={32} color="#6B7280" />}
      <Text weight="semibold" className="text-h2 text-text-primary mt-3 text-center">
        {title}
      </Text>
      {message ? (
        <Text className="text-body text-text-secondary text-center mt-2">
          {message}
        </Text>
      ) : null}
    </View>
  );
}

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View className="mt-4 p-3 bg-danger/10 border border-danger rounded-card">
      <Text weight="medium" className="text-danger text-caption">
        {message}
      </Text>
    </View>
  );
}

export function SuccessBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View className="mt-4 p-3 bg-success/10 border border-success rounded-card">
      <Text weight="medium" className="text-success text-caption">
        {message}
      </Text>
    </View>
  );
}

export function Divider() {
  return <View className="h-px bg-border" />;
}
