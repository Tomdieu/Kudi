export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY' | 'CHF';

export type ThemePreference = 'light' | 'dark' | 'system';

export type TransactionType = 'expense' | 'income';

export type ExpenseCategoryId =
  | 'housing'
  | 'food'
  | 'transport'
  | 'utilities'
  | 'entertainment'
  | 'health'
  | 'shopping'
  | 'travel'
  | 'other';

export type IncomeCategoryId = 'salary' | 'freelance' | 'investments' | 'other';

export type CategoryId = ExpenseCategoryId | IncomeCategoryId;

export type AccountType = 'checking' | 'credit' | 'savings' | 'cash';

export type RecurrenceInterval = 'none' | 'weekly' | 'monthly' | 'yearly';

export type GoalAccent = 'emerald' | 'sky' | 'amber' | 'violet' | 'rose';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  currency: CurrencyCode;
  monthlyIncomeTarget: number;
  themePreference: ThemePreference;
  hapticsEnabled: boolean;
  hapticSoundEnabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionRecord {
  id: string;
  ownerId: string;
  type: TransactionType;
  amount: number;
  title: string;
  category: CategoryId;
  account: AccountType;
  date: string; // YYYY-MM-DD
  notes: string;
  isRecurring: boolean;
  recurrenceInterval: RecurrenceInterval;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BudgetRecord {
  id: string;
  ownerId: string;
  category: ExpenseCategoryId;
  monthlyLimit: number;
  alertThreshold: number; // 50..100
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavingsGoalRecord {
  id: string;
  ownerId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  accent: GoalAccent;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AppTab = 'overview' | 'activity' | 'budgets' | 'analytics' | 'settings';

export const CURRENCIES: Record<CurrencyCode, { symbol: string; label: string; decimals: number }> = {
  USD: { symbol: '$', label: 'US Dollar ($)', decimals: 2 },
  EUR: { symbol: '€', label: 'Euro (€)', decimals: 2 },
  GBP: { symbol: '£', label: 'British Pound (£)', decimals: 2 },
  CAD: { symbol: 'CA$', label: 'Canadian Dollar (CA$)', decimals: 2 },
  AUD: { symbol: 'A$', label: 'Australian Dollar (A$)', decimals: 2 },
  JPY: { symbol: '¥', label: 'Japanese Yen (¥)', decimals: 0 },
  CHF: { symbol: 'CHF ', label: 'Swiss Franc (CHF)', decimals: 2 },
};

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  type: 'expense' | 'income' | 'both';
  color: string;
  darkColor: string;
  surfaceClass: string;
  textClass: string;
}

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  housing: {
    id: 'housing',
    label: 'Housing',
    type: 'expense',
    color: '#0F766E',
    darkColor: '#2DD4BF',
    surfaceClass: 'bg-teal-500/12 dark:bg-teal-400/15',
    textClass: 'text-teal-700 dark:text-teal-300',
  },
  food: {
    id: 'food',
    label: 'Food & Dining',
    type: 'expense',
    color: '#D97706',
    darkColor: '#FBBF24',
    surfaceClass: 'bg-amber-500/12 dark:bg-amber-400/15',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  transport: {
    id: 'transport',
    label: 'Transport',
    type: 'expense',
    color: '#2563EB',
    darkColor: '#60A5FA',
    surfaceClass: 'bg-blue-500/12 dark:bg-blue-400/15',
    textClass: 'text-blue-700 dark:text-blue-300',
  },
  utilities: {
    id: 'utilities',
    label: 'Bills & Utilities',
    type: 'expense',
    color: '#4F46E5',
    darkColor: '#818CF8',
    surfaceClass: 'bg-indigo-500/12 dark:bg-indigo-400/15',
    textClass: 'text-indigo-700 dark:text-indigo-300',
  },
  entertainment: {
    id: 'entertainment',
    label: 'Entertainment',
    type: 'expense',
    color: '#DB2777',
    darkColor: '#F472B6',
    surfaceClass: 'bg-pink-500/12 dark:bg-pink-400/15',
    textClass: 'text-pink-700 dark:text-pink-300',
  },
  health: {
    id: 'health',
    label: 'Health & Fitness',
    type: 'expense',
    color: '#059669',
    darkColor: '#34D399',
    surfaceClass: 'bg-emerald-500/12 dark:bg-emerald-400/15',
    textClass: 'text-emerald-700 dark:text-emerald-300',
  },
  shopping: {
    id: 'shopping',
    label: 'Shopping',
    type: 'expense',
    color: '#EA580C',
    darkColor: '#FB923C',
    surfaceClass: 'bg-orange-500/12 dark:bg-orange-400/15',
    textClass: 'text-orange-700 dark:text-orange-300',
  },
  travel: {
    id: 'travel',
    label: 'Travel',
    type: 'expense',
    color: '#0284C7',
    darkColor: '#38BDF8',
    surfaceClass: 'bg-sky-500/12 dark:bg-sky-400/15',
    textClass: 'text-sky-700 dark:text-sky-300',
  },
  salary: {
    id: 'salary',
    label: 'Salary',
    type: 'income',
    color: '#059669',
    darkColor: '#10B981',
    surfaceClass: 'bg-emerald-500/12 dark:bg-emerald-400/15',
    textClass: 'text-emerald-700 dark:text-emerald-300',
  },
  freelance: {
    id: 'freelance',
    label: 'Freelance',
    type: 'income',
    color: '#0D9488',
    darkColor: '#2DD4BF',
    surfaceClass: 'bg-teal-500/12 dark:bg-teal-400/15',
    textClass: 'text-teal-700 dark:text-teal-300',
  },
  investments: {
    id: 'investments',
    label: 'Investments',
    type: 'income',
    color: '#6366F1',
    darkColor: '#818CF8',
    surfaceClass: 'bg-indigo-500/12 dark:bg-indigo-400/15',
    textClass: 'text-indigo-700 dark:text-indigo-300',
  },
  other: {
    id: 'other',
    label: 'Other',
    type: 'both',
    color: '#64748B',
    darkColor: '#94A3B8',
    surfaceClass: 'bg-slate-500/12 dark:bg-slate-400/15',
    textClass: 'text-slate-700 dark:text-slate-300',
  },
};

export const EXPENSE_CATEGORIES: ExpenseCategoryId[] = [
  'housing',
  'food',
  'transport',
  'utilities',
  'entertainment',
  'health',
  'shopping',
  'travel',
  'other',
];

export const INCOME_CATEGORIES: IncomeCategoryId[] = [
  'salary',
  'freelance',
  'investments',
  'other',
];

export const ACCOUNTS: Record<AccountType, { label: string; short: string }> = {
  checking: { label: 'Checking Account', short: 'Checking' },
  credit: { label: 'Credit Card', short: 'Credit' },
  savings: { label: 'Savings Vault', short: 'Savings' },
  cash: { label: 'Cash Wallet', short: 'Cash' },
};

export const VALIDATION_LIMITS = {
  titleMax: 80,
  notesMax: 240,
  goalNameMax: 60,
  displayNameMax: 80,
  amountMax: 10000000,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
} as const;
