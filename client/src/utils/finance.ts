import {
  FinanceAccount,
  FinanceBill,
  FinanceBudget,
  FinanceCategory,
  FinanceTransaction,
  FinanceTransactionType,
  FinancePeriod,
} from "@/api/finance";

const DAY_MS = 24 * 60 * 60 * 1000;

export function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function formatCurrency(
  value: number,
  options: { sign?: boolean } = {},
): string {
  const numeric = Number(value) || 0;
  const abs = Math.abs(numeric).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const sign = numeric < 0 ? "-" : options.sign && numeric > 0 ? "+" : "";
  return `${sign}€${abs}`;
}

export function formatAmountInput(value: string): string {
  const cleaned = value.replace(/,/g, ".");
  if (!cleaned) return "";
  const [whole, ...rest] = cleaned.split(".");
  const decimals = rest.join("").slice(0, 2);
  return rest.length ? `${whole}.${decimals}` : whole;
}

export function parseAmount(value: string): number {
  const numeric = Number(value.replace(/,/g, "."));
  return Number.isFinite(numeric) ? numeric : 0;
}

export function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

export function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

export function startOfWeekMonday(date: Date): Date {
  const next = startOfDay(date);
  const day = (next.getDay() + 6) % 7;
  next.setDate(next.getDate() - day);
  return next;
}

export function startOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 0, 1, 0, 0, 0, 0);
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function formatShortDate(date: Date): string {
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

export function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateInput(value?: string | null): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return new Date(year, month - 1, day);
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function transactionsInRange(
  transactions: FinanceTransaction[],
  start: Date,
  end: Date,
): FinanceTransaction[] {
  return transactions.filter((transaction) => {
    const date = new Date(transaction.occurredAt);
    return (
      !Number.isNaN(date.getTime()) &&
      date.getTime() >= start.getTime() &&
      date.getTime() < end.getTime()
    );
  });
}

export function monthTransactions(
  transactions: FinanceTransaction[],
  month: Date,
): FinanceTransaction[] {
  return transactionsInRange(
    transactions,
    startOfMonth(month),
    addMonths(startOfMonth(month), 1),
  );
}

export function monthSummary(
  transactions: FinanceTransaction[],
  month: Date,
) {
  const current = monthTransactions(transactions, month);
  const previous = monthTransactions(transactions, addMonths(month, -1));
  const spent = roundMoney(
    current
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const income = roundMoney(
    current
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const previousSpent = roundMoney(
    previous
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const changePercent =
    previousSpent > 0
      ? Math.round(((spent - previousSpent) / previousSpent) * 100)
      : null;
  return { current, spent, income, previousSpent, changePercent };
}

export function totalBalance(accounts: FinanceAccount[]): number {
  return roundMoney(
    accounts
      .filter((account) => account.includeInTotal)
      .reduce((sum, account) => sum + account.balance, 0),
  );
}

export function accountBalanceAt(
  account: FinanceAccount,
  transactions: FinanceTransaction[],
  endExclusive: Date,
): number {
  let balance = account.startingBalance;
  for (const tx of transactions) {
    const date = new Date(tx.occurredAt);
    if (Number.isNaN(date.getTime()) || date.getTime() >= endExclusive.getTime()) {
      continue;
    }
    if (tx.type === "income" && tx.accountId === account.id) {
      balance += tx.amount;
    } else if (tx.type === "expense" && tx.accountId === account.id) {
      balance -= tx.amount;
    } else if (tx.type === "transfer") {
      if (tx.toAccountId === account.id) balance += tx.amount;
      if (tx.fromAccountId === account.id) balance -= tx.amount;
    }
  }
  return roundMoney(balance);
}

export function balanceSeries(
  accounts: FinanceAccount[],
  transactions: FinanceTransaction[],
  months = 6,
  anchor = new Date(),
) {
  const anchorMonth = startOfMonth(anchor);
  return Array.from({ length: months }, (_, index) => {
    const month = addMonths(anchorMonth, -(months - 1 - index));
    const end = addMonths(month, 1);
    const value = roundMoney(
      accounts.reduce(
        (sum, account) => sum + accountBalanceAt(account, transactions, end),
        0,
      ),
    );
    return {
      month,
      label: month.toLocaleDateString("en-US", { month: "short" }),
      value,
    };
  });
}

export function accountMonthTotals(
  accountId: string,
  transactions: FinanceTransaction[],
  month: Date,
) {
  const current = monthTransactions(transactions, month);
  let incoming = 0;
  let outgoing = 0;
  for (const tx of current) {
    if (tx.type === "income" && tx.accountId === accountId) {
      incoming += tx.amount;
    } else if (tx.type === "expense" && tx.accountId === accountId) {
      outgoing += tx.amount;
    } else if (tx.type === "transfer") {
      if (tx.toAccountId === accountId) incoming += tx.amount;
      if (tx.fromAccountId === accountId) outgoing += tx.amount;
    }
  }
  return { incoming: roundMoney(incoming), outgoing: roundMoney(outgoing) };
}

export function accountTransactions(
  transactions: FinanceTransaction[],
  accountId: string,
): FinanceTransaction[] {
  return transactions
    .filter(
      (tx) =>
        tx.accountId === accountId ||
        tx.fromAccountId === accountId ||
        tx.toAccountId === accountId,
    )
    .slice()
    .sort(
      (a, b) =>
        new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
    );
}

export function budgetPeriodRange(period: FinancePeriod, month: Date) {
  if (period === "weekly") {
    const now = new Date();
    const reference = isSameMonth(now, month) ? now : startOfMonth(month);
    const start = startOfWeekMonday(reference);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return { start, end };
  }
  if (period === "yearly") {
    const start = startOfYear(month);
    return {
      start,
      end: new Date(start.getFullYear() + 1, 0, 1, 0, 0, 0, 0),
    };
  }
  const start = startOfMonth(month);
  return { start, end: addMonths(start, 1) };
}

export type BudgetRow = {
  budget: FinanceBudget;
  spent: number;
  remaining: number;
  percent: number;
  progress: number;
  over: boolean;
  periodStart: Date;
  periodEnd: Date;
};

export function budgetRows(
  budgets: FinanceBudget[],
  transactions: FinanceTransaction[],
  month: Date,
): BudgetRow[] {
  return budgets
    .filter((budget) => budget.category)
    .map((budget) => {
      const { start, end } = budgetPeriodRange(budget.period, month);
      const spent = roundMoney(
        transactionsInRange(transactions, start, end)
          .filter(
            (tx) =>
              tx.type === "expense" && tx.categoryId === budget.categoryId,
          )
          .reduce((sum, tx) => sum + tx.amount, 0),
      );
      const remaining = roundMoney(budget.limitAmount - spent);
      const percent =
        budget.limitAmount > 0
          ? Math.round((spent / budget.limitAmount) * 100)
          : 0;
      return {
        budget,
        spent,
        remaining,
        percent,
        progress: budget.limitAmount > 0 ? spent / budget.limitAmount : 0,
        over: spent > budget.limitAmount,
        periodStart: start,
        periodEnd: end,
      };
    })
    .sort((a, b) => b.percent - a.percent);
}

export function monthlyBudgetTotals(
  budgets: FinanceBudget[],
  transactions: FinanceTransaction[],
  month: Date,
) {
  const monthly = budgets.filter((budget) => budget.period === "monthly");
  const limit = roundMoney(
    monthly.reduce((sum, budget) => sum + budget.limitAmount, 0),
  );
  const spent = monthSummary(transactions, month).spent;
  const remaining = roundMoney(limit - spent);
  const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
  return {
    monthly,
    limit,
    spent,
    remaining,
    percent,
    progress: limit > 0 ? spent / limit : 0,
  };
}

export type CategorySpend = {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  amount: number;
  share: number;
};

export function categoryBreakdown(
  transactions: FinanceTransaction[],
  categories: FinanceCategory[],
  start: Date,
  end: Date,
  type: FinanceTransactionType = "expense",
): { items: CategorySpend[]; total: number } {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map<string, number>();
  for (const tx of transactionsInRange(transactions, start, end)) {
    if (tx.type !== type) continue;
    const key = tx.categoryId ?? "uncategorized";
    totals.set(key, (totals.get(key) ?? 0) + tx.amount);
  }
  const total = roundMoney([...totals.values()].reduce((sum, v) => sum + v, 0));
  const items = [...totals.entries()]
    .map(([categoryId, amount]) => {
      const category = categoryMap.get(categoryId);
      return {
        categoryId,
        name: category?.name ?? "Other",
        color: category?.color ?? "#9CA3AF",
        icon: category?.icon ?? "more-horizontal",
        amount: roundMoney(amount),
        share: total > 0 ? Math.round((amount / total) * 100) : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);
  return { items, total };
}

export type ReportPeriod = "week" | "month" | "year";

export function reportRange(period: ReportPeriod, anchor = new Date()) {
  if (period === "week") {
    const start = startOfWeekMonday(anchor);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const previousStart = new Date(start);
    previousStart.setDate(previousStart.getDate() - 7);
    return { start, end, previousStart, previousEnd: start };
  }
  if (period === "year") {
    const start = startOfYear(anchor);
    const end = new Date(start.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
    const previousStart = new Date(start.getFullYear() - 1, 0, 1, 0, 0, 0, 0);
    return { start, end, previousStart, previousEnd: start };
  }
  const start = startOfMonth(anchor);
  const end = addMonths(start, 1);
  const previousStart = addMonths(start, -1);
  return { start, end, previousStart, previousEnd: start };
}

export function monthlySpendSeries(
  transactions: FinanceTransaction[],
  months = 6,
  anchor = new Date(),
) {
  const anchorMonth = startOfMonth(anchor);
  return Array.from({ length: months }, (_, index) => {
    const month = addMonths(anchorMonth, -(months - 1 - index));
    const value = monthSummary(transactions, month).spent;
    return {
      month,
      label: month.toLocaleDateString("en-US", { month: "short" }),
      value,
    };
  });
}

export type TransactionGroup = {
  key: string;
  label: string;
  total: number;
  transactions: FinanceTransaction[];
};

export function formatTransactionDayLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  if (isSameDay(date, now)) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDay(date, yesterday)) return "Yesterday";
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function formatTransactionShortDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  if (isSameDay(date, now)) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDay(date, yesterday)) return "Yesterday";
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

export function groupTransactionsByDay(
  transactions: FinanceTransaction[],
): TransactionGroup[] {
  const sorted = transactions
    .slice()
    .sort(
      (a, b) =>
        new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
    );
  const groups = new Map<string, TransactionGroup>();
  for (const tx of sorted) {
    const date = new Date(tx.occurredAt);
    if (Number.isNaN(date.getTime())) continue;
    const key = formatDateInput(date);
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        label: formatTransactionDayLabel(tx.occurredAt),
        total: 0,
        transactions: [],
      };
      groups.set(key, group);
    }
    group.transactions.push(tx);
    if (tx.type === "income") group.total += tx.amount;
    if (tx.type === "expense") group.total -= tx.amount;
  }
  return [...groups.values()].map((group) => ({
    ...group,
    total: roundMoney(group.total),
  }));
}

export function transactionTitle(tx: FinanceTransaction): string {
  if (tx.title?.trim()) return tx.title.trim();
  if (tx.type === "transfer") {
    const name = tx.toAccount?.name ?? tx.fromAccount?.name;
    return name ? `To ${name}` : "Transfer";
  }
  return tx.category?.name ?? "Transaction";
}

export function transactionSubtitle(
  tx: FinanceTransaction,
  mode: "transactions" | "account" = "transactions",
): string {
  if (tx.type === "transfer") {
    const from = tx.fromAccount?.name ?? "Account";
    const to = tx.toAccount?.name ?? "Account";
    return mode === "account" ? `Transfer · ${to}` : `${from} to ${to}`;
  }
  const category = tx.category?.name ?? "Other";
  if (mode === "account") {
    return `${category} · ${formatTransactionShortDay(tx.occurredAt)}`;
  }
  const date = new Date(tx.occurredAt);
  const today = isSameDay(date, new Date());
  const second = today
    ? "Today"
    : (tx.account?.name ?? formatTransactionShortDay(tx.occurredAt));
  return `${category} · ${second}`;
}

export function formatTransactionAmount(tx: FinanceTransaction): string {
  if (tx.type === "transfer") return formatCurrency(tx.amount);
  if (tx.type === "income") return formatCurrency(tx.amount, { sign: true });
  return formatCurrency(-tx.amount);
}

export function formatTransactionDateLong(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const day = date.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
  return `${day}, ${time}`;
}

export function formatDueDate(value?: string | null): string {
  const date = parseDateInput(value);
  if (!date) return "";
  const now = startOfDay(new Date());
  const due = startOfDay(date);
  const diff = Math.round((due.getTime() - now.getTime()) / DAY_MS);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatFinanceRepeat(repeat?: string | null): string {
  switch (repeat) {
    case "daily":
      return "Every day";
    case "weekdays":
      return "Every weekday";
    case "weekly":
      return "Every week";
    case "biweekly":
      return "Every 2 weeks";
    case "monthly":
      return "Every month";
    case "yearly":
      return "Every year";
    default:
      return "Does not repeat";
  }
}

export function billDaysUntil(nextDue: string): number {
  const due = parseDateInput(nextDue);
  if (!due) return Infinity;
  return Math.round((startOfDay(due).getTime() - startOfDay(new Date()).getTime()) / DAY_MS);
}

export function groupBills(bills: FinanceBill[]) {
  const sorted = bills
    .slice()
    .sort(
      (a, b) =>
        (parseDateInput(a.nextDue)?.getTime() ?? 0) -
        (parseDateInput(b.nextDue)?.getTime() ?? 0),
    );
  const dueThisWeek: FinanceBill[] = [];
  const later: FinanceBill[] = [];
  for (const bill of sorted) {
    const days = billDaysUntil(bill.nextDue);
    if (days <= 7) dueThisWeek.push(bill);
    else later.push(bill);
  }
  return { dueThisWeek, later };
}

export function billReminderLabel(days: number): string {
  if (days <= 0) return "On due date";
  if (days === 1) return "1 day before";
  return `${days} days before`;
}

export function formatUpdatedAt(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
  if (isSameDay(date, now)) return `updated today at ${time}`;
  return `updated ${date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  })} at ${time}`;
}

export function accountTypeLabel(type: string): string {
  switch (type) {
    case "card":
      return "Debit card";
    case "savings":
      return "Savings";
    case "cash":
      return "Wallet";
    case "credit":
      return "Credit";
    default:
      return type;
  }
}

export function defaultCategory(
  categories: FinanceCategory[],
  type: "expense" | "income",
): FinanceCategory | null {
  const matching = categories.filter((category) => category.type === type);
  return (
    matching.find((category) => category.name === "Other") ??
    matching[0] ??
    null
  );
}

export function filterTransactions(
  transactions: FinanceTransaction[],
  options: {
    kind?: "all" | "expense" | "income";
    search?: string;
    accountId?: string | null;
    categoryId?: string | null;
  },
) {
  const search = (options.search ?? "").trim().toLowerCase();
  return transactions.filter((tx) => {
    if (options.kind && options.kind !== "all" && tx.type !== options.kind) {
      return false;
    }
    if (options.accountId) {
      const matchesAccount =
        tx.accountId === options.accountId ||
        tx.fromAccountId === options.accountId ||
        tx.toAccountId === options.accountId;
      if (!matchesAccount) return false;
    }
    if (options.categoryId && tx.categoryId !== options.categoryId) {
      return false;
    }
    if (!search) return true;
    const haystack = [
      transactionTitle(tx),
      tx.note ?? "",
      tx.category?.name ?? "",
      tx.account?.name ?? "",
      tx.fromAccount?.name ?? "",
      tx.toAccount?.name ?? "",
    ];
    return haystack.some((value) => value.toLowerCase().includes(search));
  });
}
