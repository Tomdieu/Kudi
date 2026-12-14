import React, { useMemo } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Coffee,
  CreditCard,
  Plus,
  Repeat,
  ShoppingCart,
  Train,
  Zap,
} from 'lucide-react';
import {
  ACCOUNTS,
  BudgetRecord,
  CATEGORIES,
  CurrencyCode,
  SavingsGoalRecord,
  TransactionRecord,
} from '../types/expense';
import { formatMoney, formatMonthLabel, formatShortDate, getTodayISO } from '../utils/formatters';
import { HapticButton } from './HapticButton';
import { CategoryIcon } from './CategoryIcon';

interface OverviewTabProps {
  monthKey: string;
  currency: CurrencyCode;
  monthlyIncomeTarget: number;
  transactions: TransactionRecord[];
  budgets: BudgetRecord[];
  goals: SavingsGoalRecord[];
  onQuickPreset: (preset: {
    title: string;
    amount: number;
    category: TransactionRecord['category'];
    type: TransactionRecord['type'];
  }) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onNavigateTab: (tab: 'activity' | 'budgets' | 'analytics') => void;
  onOpenNewModal: (type?: 'expense' | 'income') => void;
}

const QUICK_PRESETS = [
  { label: 'Coffee', title: 'Coffee & Pastry', amount: 6.5, category: 'food' as const, type: 'expense' as const, icon: Coffee },
  { label: 'Groceries', title: 'Grocery Run', amount: 48.0, category: 'food' as const, type: 'expense' as const, icon: ShoppingCart },
  { label: 'Transit', title: 'Transit Fare', amount: 4.5, category: 'transport' as const, type: 'expense' as const, icon: Train },
  { label: 'Utility', title: 'Utility Bill', amount: 75.0, category: 'utilities' as const, type: 'expense' as const, icon: Zap },
];

export const OverviewTab: React.FC<OverviewTabProps> = ({
  monthKey,
  currency,
  monthlyIncomeTarget,
  transactions,
  budgets,
  goals,
  onQuickPreset,
  onEditTransaction,
  onNavigateTab,
  onOpenNewModal,
}) => {
  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.date.startsWith(monthKey)),
    [transactions, monthKey]
  );

  const stats = useMemo(() => {
    let income = 0;
    let expense = 0;
    const byCategory: Record<string, number> = {};

    for (const tx of monthTransactions) {
      if (tx.type === 'income') {
        income += tx.amount;
      } else {
        expense += tx.amount;
        byCategory[tx.category] = (byCategory[tx.category] || 0) + tx.amount;
      }
    }

    const net = income - expense;
    const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;
    const daysElapsed = Math.max(1, Number(getTodayISO().slice(8, 10)));
    const dailyAvg = expense / daysElapsed;

    return { income, expense, net, savingsRate, dailyAvg, byCategory };
  }, [monthTransactions]);

  const recurringEntries = useMemo(
    () => transactions.filter((t) => t.isRecurring).slice(0, 4),
    [transactions]
  );

  const recentEntries = useMemo(() => monthTransactions.slice(0, 6), [monthTransactions]);

  const budgetRows = useMemo(() => {
    return budgets.slice(0, 4).map((b) => {
      const spent = stats.byCategory[b.category] || 0;
      const pct = Math.min(100, Math.round((spent / b.monthlyLimit) * 100));
      const isOver = spent > b.monthlyLimit;
      const isWarn = !isOver && pct >= b.alertThreshold;
      return { ...b, spent, pct, isOver, isWarn };
    });
  }, [budgets, stats.byCategory]);

  const incomeRatio = Math.min(
    100,
    Math.round((stats.expense / Math.max(stats.income || monthlyIncomeTarget || 1, 1)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Main 2-column balanced desktop grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Dominant Focal Anchor: Monthly Cashflow Hero */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Net Cashflow · {formatMonthLabel(monthKey)}
                </p>
                <h1 className="text-3xl sm:text-4xl font-extrabold font-mono-num tracking-tight mt-1 text-slate-900 dark:text-white">
                  {formatMoney(stats.net, currency, { signed: true })}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <HapticButton
                  haptic="medium"
                  onClick={() => onOpenNewModal('expense')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Expense
                </HapticButton>
                <HapticButton
                  haptic="light"
                  onClick={() => onOpenNewModal('income')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#1D212C] text-slate-800 dark:text-slate-200 text-xs font-semibold whitespace-nowrap"
                >
                  + Income
                </HapticButton>
              </div>
            </div>

            {/* Income vs Expense Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80">
              <div>
                <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <ArrowDownRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Income</span>
                </div>
                <p className="text-lg font-bold font-mono-num text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatMoney(stats.income, currency)}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <ArrowUpRight className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <span>Spent</span>
                </div>
                <p className="text-lg font-bold font-mono-num text-slate-900 dark:text-white mt-0.5">
                  {formatMoney(stats.expense, currency)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Daily Avg</p>
                <p className="text-lg font-bold font-mono-num text-slate-900 dark:text-white mt-0.5">
                  {formatMoney(stats.dailyAvg, currency)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Savings Rate</p>
                <p className="text-lg font-bold font-mono-num text-slate-900 dark:text-white mt-0.5">
                  {stats.savingsRate}%
                </p>
              </div>
            </div>
          </div>

          {/* Utilization bar + Quick Presets */}
          <div className="mt-6 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                <span>Monthly income utilized</span>
                <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-200">
                  {incomeRatio}% of {formatMoney(stats.income || monthlyIncomeTarget, currency)}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#1E222D] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    incomeRatio > 95
                      ? 'bg-rose-500'
                      : incomeRatio > 75
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${incomeRatio}%` }}
                />
              </div>
            </div>

            <div className="pt-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                1-Tap Haptic Quick Log
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {QUICK_PRESETS.map((preset) => {
                  const Icon = preset.icon;
                  return (
                    <HapticButton
                      key={preset.label}
                      haptic="medium"
                      onClick={() =>
                        onQuickPreset({
                          title: preset.title,
                          amount: preset.amount,
                          category: preset.category,
                          type: preset.type,
                        })
                      }
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1A1D26] border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 flex items-center justify-between gap-2 text-left"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                        <span className="text-xs font-semibold truncate">{preset.label}</span>
                      </span>
                      <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400 shrink-0">
                        {formatMoney(preset.amount, currency)}
                      </span>
                    </HapticButton>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Budget Guardrails + Savings Vaults */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold tracking-tight">Budget Guardrails</h2>
              <HapticButton
                haptic="light"
                onClick={() => onNavigateTab('budgets')}
                className="min-h-[36px] px-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
              >
                Manage All
              </HapticButton>
            </div>

            {budgetRows.length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No category budgets configured yet.
              </div>
            ) : (
              <div className="space-y-4">
                {budgetRows.map((b) => {
                  const meta = CATEGORIES[b.category];
                  return (
                    <div key={b.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.surfaceClass} ${meta.textClass}`}>
                            <CategoryIcon category={b.category} className="w-3.5 h-3.5" />
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {meta.label}
                          </span>
                        </div>
                        <span className="font-mono-num text-slate-600 dark:text-slate-300 shrink-0">
                          {formatMoney(b.spent, currency)} / {formatMoney(b.monthlyLimit, currency)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-[#1E222D] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            b.isOver
                              ? 'bg-rose-500'
                              : b.isWarn
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${b.pct}%` }}
                        />
                      </div>
                      {(b.isOver || b.isWarn) && (
                        <p className={`text-[11px] font-medium ${b.isOver ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`}>
                          {b.isOver
                            ? `Over budget by ${formatMoney(b.spent - b.monthlyLimit, currency)}`
                            : `${b.pct}% used · Approaching limit`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Savings Vault Preview */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Savings Vaults
              </span>
              <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                {goals.length} active
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {goals.slice(0, 2).map((goal) => {
                const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
                return (
                  <HapticButton
                    key={goal.id}
                    haptic="light"
                    onClick={() => onNavigateTab('budgets')}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-[#181B23] border border-slate-200/70 dark:border-slate-800 text-left"
                  >
                    <p className="text-xs font-semibold truncate text-slate-800 dark:text-slate-200">
                      {goal.name}
                    </p>
                    <p className="text-sm font-bold font-mono-num mt-0.5 text-slate-900 dark:text-white">
                      {formatMoney(goal.currentAmount, currency)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono-num">
                      {pct}% of {formatMoney(goal.targetAmount, currency, { compact: true })}
                    </p>
                  </HapticButton>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row: Recent Activity + Recurring Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold tracking-tight">Recent Transactions</h2>
            <HapticButton
              haptic="light"
              onClick={() => onNavigateTab('activity')}
              className="min-h-[36px] px-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              View Ledger
            </HapticButton>
          </div>

          {recentEntries.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                No transactions logged for {formatMonthLabel(monthKey)}.
              </p>
              <HapticButton
                haptic="medium"
                onClick={() => onOpenNewModal('expense')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Log First Entry
              </HapticButton>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentEntries.map((tx) => {
                const cat = CATEGORIES[tx.category] || CATEGORIES.other;
                return (
                  <HapticButton
                    key={tx.id}
                    haptic="light"
                    showRipple={false}
                    onClick={() => onEditTransaction(tx)}
                    className="w-full min-h-[60px] py-3 px-2 -mx-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-[#181B23] flex items-center justify-between gap-3 text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cat.surfaceClass} ${cat.textClass}`}>
                        <CategoryIcon category={tx.category} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {tx.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {cat.label} · {ACCOUNTS[tx.account].short} · {formatShortDate(tx.date)}
                          {tx.isRecurring ? ' · Recurring' : ''}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-bold font-mono-num shrink-0 ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatMoney(tx.amount, currency)}
                    </span>
                  </HapticButton>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold tracking-tight">Recurring Schedule</h2>
            <Repeat className="w-4 h-4 text-slate-400" />
          </div>

          {recurringEntries.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              Mark an expense or salary as recurring to track fixed commitments here.
            </p>
          ) : (
            <div className="space-y-3">
              {recurringEntries.map((item) => (
                <HapticButton
                  key={item.id}
                  haptic="light"
                  onClick={() => onEditTransaction(item)}
                  className="w-full min-h-[54px] p-3 rounded-2xl bg-slate-50 dark:bg-[#181B23] border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-3 text-left"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                      {item.recurrenceInterval} · {ACCOUNTS[item.account].short}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-bold font-mono-num shrink-0 ${
                      item.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {item.type === 'income' ? '+' : '-'}
                    {formatMoney(item.amount, currency)}
                  </span>
                </HapticButton>
              ))}
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5" />
              Analytics & breakdowns
            </span>
            <HapticButton
              haptic="light"
              onClick={() => onNavigateTab('analytics')}
              className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              Open Charts
            </HapticButton>
          </div>
        </section>
      </div>
    </div>
  );
};
