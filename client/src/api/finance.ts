import { gql } from "urql";

export type FinanceAccountType = "card" | "savings" | "cash" | "credit";
export type FinanceTransactionType = "expense" | "income" | "transfer";
export type FinanceCategoryType = "expense" | "income";
export type FinancePeriod = "weekly" | "monthly" | "yearly";

export interface FinanceAccount {
  id: string;
  name: string;
  type: FinanceAccountType;
  startingBalance: number;
  balance: number;
  color: string;
  currency: string;
  includeInTotal: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface FinanceCategory {
  id: string;
  name: string;
  type: FinanceCategoryType;
  icon: string;
  color: string;
}

export interface FinanceTransaction {
  id: string;
  type: FinanceTransactionType;
  title: string;
  amount: number;
  note: string | null;
  occurredAt: string;
  repeat: string;
  categoryId: string | null;
  category: FinanceCategory | null;
  accountId: string | null;
  account: FinanceAccount | null;
  fromAccountId: string | null;
  fromAccount: FinanceAccount | null;
  toAccountId: string | null;
  toAccount: FinanceAccount | null;
  createdAt?: string | null;
}

export interface FinanceBudget {
  id: string;
  categoryId: string;
  category: FinanceCategory | null;
  limitAmount: number;
  period: FinancePeriod;
  alertThreshold: number;
  carryOver: boolean;
  startsOn: string | null;
  createdAt?: string | null;
}

export interface FinanceBill {
  id: string;
  name: string;
  amount: number;
  categoryId: string | null;
  category: FinanceCategory | null;
  accountId: string | null;
  account: FinanceAccount | null;
  repeat: string;
  nextDue: string;
  reminderDays: number;
  createdAt?: string | null;
}

const ACCOUNT_FIELDS = gql`
  fragment FinanceAccountFields on FinanceAccount {
    id
    name
    type
    startingBalance
    balance
    color
    currency
    includeInTotal
    createdAt
    updatedAt
  }
`;

const CATEGORY_FIELDS = gql`
  fragment FinanceCategoryFields on FinanceCategory {
    id
    name
    type
    icon
    color
  }
`;

const TRANSACTION_FIELDS = gql`
  fragment FinanceTransactionFields on FinanceTransaction {
    id
    type
    title
    amount
    note
    occurredAt
    repeat
    categoryId
    category {
      ...FinanceCategoryFields
    }
    accountId
    account {
      ...FinanceAccountFields
    }
    fromAccountId
    fromAccount {
      ...FinanceAccountFields
    }
    toAccountId
    toAccount {
      ...FinanceAccountFields
    }
    createdAt
  }
`;

const BUDGET_FIELDS = gql`
  fragment FinanceBudgetFields on FinanceBudget {
    id
    categoryId
    category {
      ...FinanceCategoryFields
    }
    limitAmount
    period
    alertThreshold
    carryOver
    startsOn
    createdAt
  }
`;

const BILL_FIELDS = gql`
  fragment FinanceBillFields on FinanceBill {
    id
    name
    amount
    categoryId
    category {
      ...FinanceCategoryFields
    }
    accountId
    account {
      ...FinanceAccountFields
    }
    repeat
    nextDue
    reminderDays
    createdAt
  }
`;

export const FinanceDataQuery = gql`
  ${ACCOUNT_FIELDS}
  ${CATEGORY_FIELDS}
  ${TRANSACTION_FIELDS}
  ${BUDGET_FIELDS}
  ${BILL_FIELDS}
  query FinanceData {
    financeAccounts {
      ...FinanceAccountFields
    }
    financeCategories {
      ...FinanceCategoryFields
    }
    financeTransactions {
      ...FinanceTransactionFields
    }
    financeBudgets {
      ...FinanceBudgetFields
    }
    financeBills {
      ...FinanceBillFields
    }
  }
`;

export const FinanceTransactionQuery = gql`
  ${ACCOUNT_FIELDS}
  ${CATEGORY_FIELDS}
  ${TRANSACTION_FIELDS}
  query FinanceTransaction($id: ID!) {
    financeTransaction(id: $id) {
      ...FinanceTransactionFields
    }
  }
`;

export const FinanceAccountQuery = gql`
  ${ACCOUNT_FIELDS}
  query FinanceAccount($id: ID!) {
    financeAccount(id: $id) {
      ...FinanceAccountFields
    }
  }
`;

export const FinanceBudgetQuery = gql`
  ${CATEGORY_FIELDS}
  ${BUDGET_FIELDS}
  query FinanceBudget($id: ID!) {
    financeBudget(id: $id) {
      ...FinanceBudgetFields
    }
  }
`;

export const FinanceBillQuery = gql`
  ${ACCOUNT_FIELDS}
  ${CATEGORY_FIELDS}
  ${BILL_FIELDS}
  query FinanceBill($id: ID!) {
    financeBill(id: $id) {
      ...FinanceBillFields
    }
  }
`;

export const CreateFinanceAccountDocument = gql`
  ${ACCOUNT_FIELDS}
  mutation CreateFinanceAccount(
    $name: String!
    $type: String
    $startingBalance: Float
    $color: String
    $currency: String
    $includeInTotal: Boolean
  ) {
    createFinanceAccount(
      name: $name
      type: $type
      startingBalance: $startingBalance
      color: $color
      currency: $currency
      includeInTotal: $includeInTotal
    ) {
      ...FinanceAccountFields
    }
  }
`;

export const UpdateFinanceAccountDocument = gql`
  ${ACCOUNT_FIELDS}
  mutation UpdateFinanceAccount(
    $id: ID!
    $name: String!
    $type: String
    $startingBalance: Float
    $color: String
    $currency: String
    $includeInTotal: Boolean
  ) {
    updateFinanceAccount(
      id: $id
      name: $name
      type: $type
      startingBalance: $startingBalance
      color: $color
      currency: $currency
      includeInTotal: $includeInTotal
    ) {
      ...FinanceAccountFields
    }
  }
`;

export const DeleteFinanceAccountDocument = gql`
  mutation DeleteFinanceAccount($id: ID!) {
    deleteFinanceAccount(id: $id)
  }
`;

export const CreateFinanceCategoryDocument = gql`
  ${CATEGORY_FIELDS}
  mutation CreateFinanceCategory(
    $name: String!
    $type: String
    $icon: String
    $color: String
  ) {
    createFinanceCategory(name: $name, type: $type, icon: $icon, color: $color) {
      ...FinanceCategoryFields
    }
  }
`;

export const UpdateFinanceCategoryDocument = gql`
  ${CATEGORY_FIELDS}
  mutation UpdateFinanceCategory(
    $id: ID!
    $name: String!
    $type: String
    $icon: String
    $color: String
  ) {
    updateFinanceCategory(
      id: $id
      name: $name
      type: $type
      icon: $icon
      color: $color
    ) {
      ...FinanceCategoryFields
    }
  }
`;

export const DeleteFinanceCategoryDocument = gql`
  mutation DeleteFinanceCategory($id: ID!) {
    deleteFinanceCategory(id: $id)
  }
`;

export const CreateFinanceTransactionDocument = gql`
  ${ACCOUNT_FIELDS}
  ${CATEGORY_FIELDS}
  ${TRANSACTION_FIELDS}
  mutation CreateFinanceTransaction(
    $type: String!
    $amount: Float!
    $title: String
    $note: String
    $occurredAt: String!
    $repeat: String
    $categoryId: ID
    $accountId: ID
    $fromAccountId: ID
    $toAccountId: ID
  ) {
    createFinanceTransaction(
      type: $type
      amount: $amount
      title: $title
      note: $note
      occurredAt: $occurredAt
      repeat: $repeat
      categoryId: $categoryId
      accountId: $accountId
      fromAccountId: $fromAccountId
      toAccountId: $toAccountId
    ) {
      ...FinanceTransactionFields
    }
  }
`;

export const UpdateFinanceTransactionDocument = gql`
  ${ACCOUNT_FIELDS}
  ${CATEGORY_FIELDS}
  ${TRANSACTION_FIELDS}
  mutation UpdateFinanceTransaction(
    $id: ID!
    $type: String!
    $amount: Float!
    $title: String
    $note: String
    $occurredAt: String!
    $repeat: String
    $categoryId: ID
    $accountId: ID
    $fromAccountId: ID
    $toAccountId: ID
  ) {
    updateFinanceTransaction(
      id: $id
      type: $type
      amount: $amount
      title: $title
      note: $note
      occurredAt: $occurredAt
      repeat: $repeat
      categoryId: $categoryId
      accountId: $accountId
      fromAccountId: $fromAccountId
      toAccountId: $toAccountId
    ) {
      ...FinanceTransactionFields
    }
  }
`;

export const DeleteFinanceTransactionDocument = gql`
  mutation DeleteFinanceTransaction($id: ID!) {
    deleteFinanceTransaction(id: $id)
  }
`;

export const CreateFinanceBudgetDocument = gql`
  ${CATEGORY_FIELDS}
  ${BUDGET_FIELDS}
  mutation CreateFinanceBudget(
    $categoryId: ID!
    $limitAmount: Float!
    $period: String
    $alertThreshold: Int
    $carryOver: Boolean
    $startsOn: String
  ) {
    createFinanceBudget(
      categoryId: $categoryId
      limitAmount: $limitAmount
      period: $period
      alertThreshold: $alertThreshold
      carryOver: $carryOver
      startsOn: $startsOn
    ) {
      ...FinanceBudgetFields
    }
  }
`;

export const UpdateFinanceBudgetDocument = gql`
  ${CATEGORY_FIELDS}
  ${BUDGET_FIELDS}
  mutation UpdateFinanceBudget(
    $id: ID!
    $categoryId: ID!
    $limitAmount: Float!
    $period: String
    $alertThreshold: Int
    $carryOver: Boolean
    $startsOn: String
  ) {
    updateFinanceBudget(
      id: $id
      categoryId: $categoryId
      limitAmount: $limitAmount
      period: $period
      alertThreshold: $alertThreshold
      carryOver: $carryOver
      startsOn: $startsOn
    ) {
      ...FinanceBudgetFields
    }
  }
`;

export const DeleteFinanceBudgetDocument = gql`
  mutation DeleteFinanceBudget($id: ID!) {
    deleteFinanceBudget(id: $id)
  }
`;

export const CreateFinanceBillDocument = gql`
  ${ACCOUNT_FIELDS}
  ${CATEGORY_FIELDS}
  ${BILL_FIELDS}
  mutation CreateFinanceBill(
    $name: String!
    $amount: Float!
    $categoryId: ID
    $accountId: ID
    $repeat: String
    $nextDue: String!
    $reminderDays: Int
  ) {
    createFinanceBill(
      name: $name
      amount: $amount
      categoryId: $categoryId
      accountId: $accountId
      repeat: $repeat
      nextDue: $nextDue
      reminderDays: $reminderDays
    ) {
      ...FinanceBillFields
    }
  }
`;

export const UpdateFinanceBillDocument = gql`
  ${ACCOUNT_FIELDS}
  ${CATEGORY_FIELDS}
  ${BILL_FIELDS}
  mutation UpdateFinanceBill(
    $id: ID!
    $name: String!
    $amount: Float!
    $categoryId: ID
    $accountId: ID
    $repeat: String
    $nextDue: String!
    $reminderDays: Int
  ) {
    updateFinanceBill(
      id: $id
      name: $name
      amount: $amount
      categoryId: $categoryId
      accountId: $accountId
      repeat: $repeat
      nextDue: $nextDue
      reminderDays: $reminderDays
    ) {
      ...FinanceBillFields
    }
  }
`;

export const DeleteFinanceBillDocument = gql`
  mutation DeleteFinanceBill($id: ID!) {
    deleteFinanceBill(id: $id)
  }
`;

export type FinanceAllData = {
  financeAccounts: FinanceAccount[];
  financeCategories: FinanceCategory[];
  financeTransactions: FinanceTransaction[];
  financeBudgets: FinanceBudget[];
  financeBills: FinanceBill[];
};

export type FinanceTransactionMutationVars = {
  id?: string;
  type: FinanceTransactionType;
  amount: number;
  title: string | null;
  note: string | null;
  occurredAt: string;
  repeat: string;
  categoryId: string | null;
  accountId: string | null;
  fromAccountId: string | null;
  toAccountId: string | null;
};
