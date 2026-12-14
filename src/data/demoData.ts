import {
  BudgetRecord,
  SavingsGoalRecord,
  TransactionRecord,
  UserProfile,
} from '../types/expense';
import { getDaysAgoISO, getMonthKey } from '../utils/formatters';

export const DEFAULT_LOCAL_PROFILE: UserProfile = {
  ownerId: 'local-user',
  displayName: 'Personal Ledger',
  currency: 'USD',
  monthlyIncomeTarget: 6200,
  themePreference: 'system',
  hapticsEnabled: true,
  hapticSoundEnabled: true,
};

function monthDay(offsetMonths: number, day: number): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + offsetMonths, day);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function buildDemoTransactions(ownerId: string): Omit<TransactionRecord, 'createdAt' | 'updatedAt'>[] {
  return [
    {
      id: 'tx_demo_01',
      ownerId,
      type: 'income',
      amount: 4850,
      title: 'Monthly Payroll Deposit',
      category: 'salary',
      account: 'checking',
      date: monthDay(0, 1),
      notes: 'Primary salary direct deposit',
      isRecurring: true,
      recurrenceInterval: 'monthly',
    },
    {
      id: 'tx_demo_02',
      ownerId,
      type: 'expense',
      amount: 1650,
      title: 'Apartment Lease',
      category: 'housing',
      account: 'checking',
      date: monthDay(0, 2),
      notes: 'Monthly rent autopay',
      isRecurring: true,
      recurrenceInterval: 'monthly',
    },
    {
      id: 'tx_demo_03',
      ownerId,
      type: 'expense',
      amount: 128.4,
      title: 'Whole Foods Market',
      category: 'food',
      account: 'credit',
      date: getDaysAgoISO(1),
      notes: 'Weekly groceries and produce',
      isRecurring: false,
      recurrenceInterval: 'none',
    },
    {
      id: 'tx_demo_04',
      ownerId,
      type: 'expense',
      amount: 84.2,
      title: 'City Electric & Fiber',
      category: 'utilities',
      account: 'checking',
      date: getDaysAgoISO(2),
      notes: 'Monthly utilities bundle',
      isRecurring: true,
      recurrenceInterval: 'monthly',
    },
    {
      id: 'tx_demo_05',
      ownerId,
      type: 'income',
      amount: 920,
      title: 'Product Advisory Retainer',
      category: 'freelance',
      account: 'savings',
      date: getDaysAgoISO(3),
      notes: 'Design systems review',
      isRecurring: false,
      recurrenceInterval: 'none',
    },
    {
      id: 'tx_demo_06',
      ownerId,
      type: 'expense',
      amount: 46.8,
      title: 'Metro Pass & Rideshare',
      category: 'transport',
      account: 'credit',
      date: getDaysAgoISO(4),
      notes: 'Commute reload',
      isRecurring: false,
      recurrenceInterval: 'none',
    },
    {
      id: 'tx_demo_07',
      ownerId,
      type: 'expense',
      amount: 64.0,
      title: 'Equinox Recovery Session',
      category: 'health',
      account: 'credit',
      date: getDaysAgoISO(5),
      notes: 'Monthly membership add-on',
      isRecurring: true,
      recurrenceInterval: 'monthly',
    },
    {
      id: 'tx_demo_08',
      ownerId,
      type: 'expense',
      amount: 34.5,
      title: 'Blue Bottle & Lunch',
      category: 'food',
      account: 'cash',
      date: getDaysAgoISO(6),
      notes: 'Team coffee catch-up',
      isRecurring: false,
      recurrenceInterval: 'none',
    },
    {
      id: 'tx_demo_09',
      ownerId,
      type: 'expense',
      amount: 215.0,
      title: 'Uniqlo & Running Shoes',
      category: 'shopping',
      account: 'credit',
      date: monthDay(-1, 18),
      notes: 'Seasonal essentials',
      isRecurring: false,
      recurrenceInterval: 'none',
    },
    {
      id: 'tx_demo_10',
      ownerId,
      type: 'income',
      amount: 4750,
      title: 'Prior Month Payroll',
      category: 'salary',
      account: 'checking',
      date: monthDay(-1, 1),
      notes: 'Monthly deposit',
      isRecurring: true,
      recurrenceInterval: 'monthly',
    },
  ];
}

export function buildDemoBudgets(ownerId: string): Omit<BudgetRecord, 'createdAt' | 'updatedAt'>[] {
  return [
    { id: 'budget_housing', ownerId, category: 'housing', monthlyLimit: 1800, alertThreshold: 90 },
    { id: 'budget_food', ownerId, category: 'food', monthlyLimit: 550, alertThreshold: 80 },
    { id: 'budget_transport', ownerId, category: 'transport', monthlyLimit: 240, alertThreshold: 80 },
    { id: 'budget_utilities', ownerId, category: 'utilities', monthlyLimit: 200, alertThreshold: 85 },
    { id: 'budget_shopping', ownerId, category: 'shopping', monthlyLimit: 320, alertThreshold: 75 },
  ];
}

export function buildDemoGoals(ownerId: string): Omit<SavingsGoalRecord, 'createdAt' | 'updatedAt'>[] {
  const currentMonth = getMonthKey();
  const nextYear = `${Number(currentMonth.split('-')[0]) + 1}-06-15`;
  const autumn = `${Number(currentMonth.split('-')[0]) + 1}-10-01`;

  return [
    {
      id: 'goal_emergency',
      ownerId,
      name: 'Emergency Reserve',
      targetAmount: 15000,
      currentAmount: 9450,
      targetDate: nextYear,
      accent: 'emerald',
    },
    {
      id: 'goal_kyoto',
      ownerId,
      name: 'Kyoto Autumn Trip',
      targetAmount: 4200,
      currentAmount: 2180,
      targetDate: autumn,
      accent: 'sky',
    },
  ];
}
