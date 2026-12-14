import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import {
  BudgetRecord,
  CATEGORIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  ExpenseCategoryId,
  GoalAccent,
  SavingsGoalRecord,
  TransactionRecord,
  VALIDATION_LIMITS,
} from '../types/expense';
import { formatMoney, formatMonthLabel, formatShortDate, getTodayISO } from '../utils/formatters';
import { HapticButton } from './HapticButton';
import { CategoryIcon } from './CategoryIcon';

interface BudgetsTabProps {
  monthKey: string;
  currency: CurrencyCode;
  transactions: TransactionRecord[];
  budgets: BudgetRecord[];
  goals: SavingsGoalRecord[];
  onUpsertBudget: (input: {
    id?: string;
    category: ExpenseCategoryId;
    monthlyLimit: number;
    alertThreshold: number;
  }) => Promise<void> | void;
  onDeleteBudget: (id: string) => Promise<void> | void;
  onAddGoal: (input: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    accent: GoalAccent;
  }) => Promise<void> | void;
  onAdjustGoal: (id: string, delta: number) => Promise<void> | void;
  onDeleteGoal: (id: string) => Promise<void> | void;
}

const GOAL_ACCENTS: Record<GoalAccent, { bar: string; text: string; bg: string }> = {
  emerald: { bar: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/12' },
  sky: { bar: 'bg-sky-500', text: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-500/12' },
  amber: { bar: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/12' },
  violet: { bar: 'bg-violet-500', text: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-500/12' },
  rose: { bar: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-500/12' },
};

export const BudgetsTab: React.FC<BudgetsTabProps> = ({
  monthKey,
  currency,
  transactions,
  budgets,
  goals,
  onUpsertBudget,
  onDeleteBudget,
  onAddGoal,
  onAdjustGoal,
  onDeleteGoal,
}) => {
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [budgetCategory, setBudgetCategory] = useState<ExpenseCategoryId>('food');
  const [budgetLimit, setBudgetLimit] = useState('500');
  const [budgetThreshold, setBudgetThreshold] = useState('80');

  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('2500');
  const [goalCurrent, setGoalCurrent] = useState('0');
  const [goalDate, setGoalDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().slice(0, 10);
  });
  const [goalAccent, setGoalAccent] = useState<GoalAccent>('emerald');

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(monthKey)) {
        map[tx.category] = (map[tx.category] || 0) + tx.amount;
      }
    }
    return map;
  }, [transactions, monthKey]);

  const budgetTotals = useMemo(() => {
    const totalCap = budgets.reduce((s, b) => s + b.monthlyLimit, 0);
    const totalSpent = budgets.reduce((s, b) => s + (spentByCategory[b.category] || 0), 0);
    return { totalCap, totalSpent };
  }, [budgets, spentByCategory]);

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitVal = parseFloat(budgetLimit);
    const threshVal = parseFloat(budgetThreshold);
    if (!Number.isFinite(limitVal) || limitVal <= 0) return;

    await onUpsertBudget({
      category: budgetCategory,
      monthlyLimit: limitVal,
      alertThreshold: Number.isFinite(threshVal) ? threshVal : 80,
    });
    setShowBudgetForm(false);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetVal = parseFloat(goalTarget);
    const currentVal = parseFloat(goalCurrent) || 0;
    if (!goalName.trim() || !Number.isFinite(targetVal) || targetVal <= 0) return;

    await onAddGoal({
      name: goalName.trim(),
      targetAmount: targetVal,
      currentAmount: Math.max(0, currentVal),
      targetDate: goalDate || getTodayISO(),
      accent: goalAccent,
    });
    setGoalName('');
    setGoalCurrent('0');
    setShowGoalForm(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Category Budgets Column */}
      <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Monthly Budgets</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {formatMonthLabel(monthKey)} · {formatMoney(budgetTotals.totalSpent, currency)} spent of{' '}
              {formatMoney(budgetTotals.totalCap, currency)} budgeted
            </p>
          </div>
          <HapticButton
            haptic="medium"
            onClick={() => setShowBudgetForm((v) => !v)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {showBudgetForm ? 'Cancel' : 'Set Budget'}
          </HapticButton>
        </div>

        {showBudgetForm && (
          <form
            onSubmit={handleSaveBudget}
            className="rounded-2xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Category
                </label>
                <select
                  value={budgetCategory}
                  onChange={(e) => setBudgetCategory(e.target.value as ExpenseCategoryId)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#222631] border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORIES[cat].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Monthly Cap ({currency})
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  max={VALIDATION_LIMITS.amountMax}
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#222631] border border-slate-200 dark:border-slate-700 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Alert at (%)
                </label>
                <input
                  type="number"
                  min="50"
                  max="100"
                  value={budgetThreshold}
                  onChange={(e) => setBudgetThreshold(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#222631] border border-slate-200 dark:border-slate-700 text-sm font-mono-num"
                />
              </div>
            </div>
            <HapticButton
              type="submit"
              haptic="success"
              className="w-full min-h-[44px] rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Save Category Cap
            </HapticButton>
          </form>
        )}

        {budgets.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            Create category caps to receive visual alerts before overspending.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {budgets.map((b) => {
              const meta = CATEGORIES[b.category];
              const spent = spentByCategory[b.category] || 0;
              const pct = Math.min(100, Math.round((spent / b.monthlyLimit) * 100));
              const remaining = b.monthlyLimit - spent;
              const isOver = spent > b.monthlyLimit;
              const isWarn = !isOver && pct >= b.alertThreshold;

              return (
                <div key={b.id} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.surfaceClass} ${meta.textClass}`}>
                        <CategoryIcon category={b.category} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {meta.label}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatMoney(spent, currency)} spent · Alert at {b.alertThreshold}%
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p className="text-sm font-bold font-mono-num text-slate-900 dark:text-white">
                          {formatMoney(b.monthlyLimit, currency)}
                        </p>
                        <p
                          className={`text-xs font-medium font-mono-num ${
                            isOver
                              ? 'text-rose-600 dark:text-rose-400'
                              : isWarn
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isOver
                            ? `${formatMoney(Math.abs(remaining), currency)} over`
                            : `${formatMoney(remaining, currency)} left`}
                        </p>
                      </div>

                      <HapticButton
                        haptic="warning"
                        onClick={() => onDeleteBudget(b.id)}
                        aria-label={`Remove ${meta.label} budget`}
                        className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </HapticButton>
                    </div>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-[#1E222D] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isOver ? 'bg-rose-500' : isWarn ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center gap-1.5 text-xs">
                    {isOver || isWarn ? (
                      <AlertCircle
                        className={`w-3.5 h-3.5 ${isOver ? 'text-rose-500' : 'text-amber-500'}`}
                      />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    )}
                    <span className="text-slate-500 dark:text-slate-400">
                      {isOver
                        ? 'Exceeded monthly cap'
                        : isWarn
                        ? 'Near threshold limit'
                        : 'On track for the month'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Savings Goals Vaults Column */}
      <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Savings Vaults</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tap quick-fund buttons to contribute toward milestones
            </p>
          </div>
          <HapticButton
            haptic="medium"
            onClick={() => setShowGoalForm((v) => !v)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#1D212C] text-slate-900 dark:text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {showGoalForm ? 'Cancel' : 'New Vault'}
          </HapticButton>
        </div>

        {showGoalForm && (
          <form
            onSubmit={handleSaveGoal}
            className="rounded-2xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 p-4 space-y-3"
          >
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Goal Name
              </label>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.goalNameMax}
                placeholder="e.g., Home Downpayment, Japan Trip"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#222631] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Target ({currency})
                </label>
                <input
                  type="number"
                  min="1"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#222631] border border-slate-200 dark:border-slate-700 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Starting ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={goalCurrent}
                  onChange={(e) => setGoalCurrent(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#222631] border border-slate-200 dark:border-slate-700 text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Target Date
                </label>
                <input
                  type="date"
                  value={goalDate}
                  onChange={(e) => setGoalDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#222631] border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Accent
                </label>
                <div className="flex items-center gap-2 min-h-[44px]">
                  {(Object.keys(GOAL_ACCENTS) as GoalAccent[]).map((acc) => (
                    <HapticButton
                      key={acc}
                      haptic="selection"
                      onClick={() => setGoalAccent(acc)}
                      aria-label={`Select ${acc} accent`}
                      className={`w-7 h-7 min-h-[28px] rounded-full ${GOAL_ACCENTS[acc].bar} ${
                        goalAccent === acc ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#181B23]' : 'opacity-60'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <HapticButton
              type="submit"
              haptic="success"
              className="w-full min-h-[44px] rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Create Savings Vault
            </HapticButton>
          </form>
        )}

        {goals.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            No savings vaults yet. Add one to track progress.
          </p>
        ) : (
          <div className="space-y-4">
            {goals.map((goal) => {
              const accent = GOAL_ACCENTS[goal.accent] || GOAL_ACCENTS.emerald;
              const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));

              return (
                <div
                  key={goal.id}
                  className="rounded-2xl bg-slate-50 dark:bg-[#181B23] border border-slate-200/70 dark:border-slate-800 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {goal.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Target {formatShortDate(goal.targetDate)} · {pct}% funded
                      </p>
                    </div>
                    <HapticButton
                      haptic="warning"
                      onClick={() => onDeleteGoal(goal.id)}
                      aria-label={`Delete ${goal.name}`}
                      className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </HapticButton>
                  </div>

                  <div className="flex items-baseline justify-between font-mono-num">
                    <span className="text-lg font-bold text-slate-900 dark:text-white">
                      {formatMoney(goal.currentAmount, currency)}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      of {formatMoney(goal.targetAmount, currency)}
                    </span>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-200/80 dark:bg-[#232734] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${accent.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <HapticButton
                      haptic="light"
                      onClick={() => onAdjustGoal(goal.id, -25)}
                      className="min-h-[40px] rounded-xl bg-white dark:bg-[#222631] border border-slate-200 dark:border-slate-700 text-xs font-semibold font-mono-num text-slate-700 dark:text-slate-200"
                    >
                      -{formatMoney(25, currency)}
                    </HapticButton>
                    <HapticButton
                      haptic="medium"
                      onClick={() => onAdjustGoal(goal.id, 25)}
                      className="min-h-[40px] rounded-xl bg-white dark:bg-[#222631] border border-slate-200 dark:border-slate-700 text-xs font-semibold font-mono-num text-emerald-700 dark:text-emerald-400"
                    >
                      +{formatMoney(25, currency)}
                    </HapticButton>
                    <HapticButton
                      haptic="success"
                      onClick={() => onAdjustGoal(goal.id, 100)}
                      className="min-h-[40px] rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold font-mono-num"
                    >
                      +{formatMoney(100, currency)}
                    </HapticButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
