import React, { useMemo, useState } from 'react';
import {
  ACCOUNTS,
  AccountType,
  CATEGORIES,
  CategoryId,
  CurrencyCode,
  TransactionRecord,
} from '../types/expense';
import { formatMoney, formatMonthLabel, shiftMonthKey } from '../utils/formatters';
import { HapticButton } from './HapticButton';
import { CategoryIcon } from './CategoryIcon';

interface AnalyticsTabProps {
  monthKey: string;
  currency: CurrencyCode;
  transactions: TransactionRecord[];
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  monthKey,
  currency,
  transactions,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(null);

  const categoryBreakdown = useMemo(() => {
    const totals: Record<string, number> = {};
    let grandTotal = 0;

    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(monthKey)) {
        totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
        grandTotal += tx.amount;
      }
    }

    const entries = Object.entries(totals)
      .map(([cat, amount]) => ({
        category: cat as CategoryId,
        amount,
        pct: grandTotal > 0 ? (amount / grandTotal) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return { entries, grandTotal };
  }, [transactions, monthKey]);

  const sixMonthSeries = useMemo(() => {
    const months: string[] = [];
    for (let i = -5; i <= 0; i++) {
      months.push(shiftMonthKey(monthKey, i));
    }

    const data = months.map((mk) => {
      let income = 0;
      let expense = 0;
      for (const tx of transactions) {
        if (tx.date.startsWith(mk)) {
          if (tx.type === 'income') income += tx.amount;
          else expense += tx.amount;
        }
      }
      const label = new Date(Number(mk.slice(0, 4)), Number(mk.slice(5, 7)) - 1, 1).toLocaleDateString(
        'en-US',
        { month: 'short' }
      );
      return { monthKey: mk, label, income, expense };
    });

    const maxVal = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
    return { data, maxVal };
  }, [transactions, monthKey]);

  const accountTotals = useMemo(() => {
    const map: Record<AccountType, { inflow: number; outflow: number }> = {
      checking: { inflow: 0, outflow: 0 },
      credit: { inflow: 0, outflow: 0 },
      savings: { inflow: 0, outflow: 0 },
      cash: { inflow: 0, outflow: 0 },
    };

    for (const tx of transactions) {
      if (!tx.date.startsWith(monthKey)) continue;
      if (tx.type === 'income') map[tx.account].inflow += tx.amount;
      else map[tx.account].outflow += tx.amount;
    }

    return map;
  }, [transactions, monthKey]);

  // SVG Donut ring geometry
  const radius = 72;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = useMemo(() => {
    let accumulatedOffset = 0;
    return categoryBreakdown.entries.map((item) => {
      const length = (item.pct / 100) * circumference;
      const seg = {
        ...item,
        dashArray: `${Math.max(0, length - 2)} ${circumference}`,
        dashOffset: -accumulatedOffset,
      };
      accumulatedOffset += length;
      return seg;
    });
  }, [categoryBreakdown.entries, circumference]);

  const activeCategoryEntry = selectedCategory
    ? categoryBreakdown.entries.find((e) => e.category === selectedCategory)
    : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive Donut Breakdown */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Expense Breakdown</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {formatMonthLabel(monthKey)} · Tap a category slice to inspect
            </p>
          </div>

          {categoryBreakdown.entries.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              No expense records in {formatMonthLabel(monthKey)} yet.
            </div>
          ) : (
            <div className="my-6 flex flex-col items-center">
              <div className="relative w-48 h-48 flex items-center justify-center">
                <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="22"
                    className="text-slate-100 dark:text-[#1E222D]"
                  />
                  {donutSegments.map((seg) => {
                    const meta = CATEGORIES[seg.category];
                    const dimmed = selectedCategory && selectedCategory !== seg.category;
                    return (
                      <circle
                        key={seg.category}
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="none"
                        stroke={meta.color}
                        strokeWidth={selectedCategory === seg.category ? 26 : 22}
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        strokeLinecap="butt"
                        opacity={dimmed ? 0.25 : 1}
                        onClick={() =>
                          setSelectedCategory((prev) =>
                            prev === seg.category ? null : seg.category
                          )
                        }
                        className="cursor-pointer transition-all duration-200"
                      />
                    );
                  })}
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-full">
                    {activeCategoryEntry
                      ? CATEGORIES[activeCategoryEntry.category].label
                      : 'Total Spent'}
                  </span>
                  <span className="text-xl font-extrabold font-mono-num text-slate-900 dark:text-white mt-0.5">
                    {formatMoney(
                      activeCategoryEntry
                        ? activeCategoryEntry.amount
                        : categoryBreakdown.grandTotal,
                      currency
                    )}
                  </span>
                  {activeCategoryEntry && (
                    <span className="text-[11px] font-semibold font-mono-num text-emerald-600 dark:text-emerald-400">
                      {activeCategoryEntry.pct.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            {categoryBreakdown.entries.slice(0, 6).map((item) => {
              const meta = CATEGORIES[item.category];
              const isSelected = selectedCategory === item.category;
              return (
                <HapticButton
                  key={item.category}
                  haptic="selection"
                  showRipple={false}
                  onClick={() =>
                    setSelectedCategory((prev) =>
                      prev === item.category ? null : item.category
                    )
                  }
                  className={`w-full min-h-[42px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-[#1E222D]'
                      : 'hover:bg-slate-50 dark:hover:bg-[#181B23]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {meta.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono-num text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {item.pct.toFixed(0)}%
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatMoney(item.amount, currency)}
                    </span>
                  </div>
                </HapticButton>
              );
            })}
          </div>
        </section>

        {/* 6-Month Cashflow Comparison Chart */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">6-Month Cashflow Trend</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Income vs Expense comparison leading up to {formatMonthLabel(monthKey)}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs shrink-0">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                Income
              </span>
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-800 dark:bg-slate-300" />
                Expense
              </span>
            </div>
          </div>

          <div className="my-8 grid grid-cols-6 gap-3 sm:gap-5 items-end h-56 pt-4">
            {sixMonthSeries.data.map((col) => {
              const incH = Math.max(4, Math.round((col.income / sixMonthSeries.maxVal) * 100));
              const expH = Math.max(4, Math.round((col.expense / sixMonthSeries.maxVal) * 100));
              const isCurrent = col.monthKey === monthKey;

              return (
                <div key={col.monthKey} className="h-full flex flex-col items-center justify-end gap-2">
                  <div className="w-full flex-1 flex items-end justify-center gap-1.5 px-1">
                    <div
                      title={`Income: ${formatMoney(col.income, currency)}`}
                      className="w-full max-w-[20px] rounded-t-lg bg-emerald-500 transition-all duration-300"
                      style={{ height: `${col.income > 0 ? incH : 3}%`, opacity: col.income > 0 ? 1 : 0.25 }}
                    />
                    <div
                      title={`Expense: ${formatMoney(col.expense, currency)}`}
                      className="w-full max-w-[20px] rounded-t-lg bg-slate-800 dark:bg-slate-300 transition-all duration-300"
                      style={{ height: `${col.expense > 0 ? expH : 3}%`, opacity: col.expense > 0 ? 1 : 0.25 }}
                    />
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      isCurrent
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {col.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Account Breakdown Strip */}
          <div className="pt-5 border-t border-slate-100 dark:border-slate-800/80">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
              Activity by Account ({formatMonthLabel(monthKey)})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(Object.keys(ACCOUNTS) as AccountType[]).map((acc) => {
                const stats = accountTotals[acc];
                return (
                  <div
                    key={acc}
                    className="rounded-2xl bg-slate-50 dark:bg-[#181B23] border border-slate-200/70 dark:border-slate-800 p-3"
                  >
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {ACCOUNTS[acc].short}
                    </p>
                    <p className="text-sm font-bold font-mono-num text-slate-900 dark:text-white mt-1">
                      -{formatMoney(stats.outflow, currency)}
                    </p>
                    <p className="text-[11px] font-mono-num text-emerald-600 dark:text-emerald-400">
                      +{formatMoney(stats.inflow, currency)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Category Spend Leaderboard */}
      <section className="rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6">
        <h2 className="text-base font-bold tracking-tight mb-4">Category Velocity</h2>
        {categoryBreakdown.entries.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Log expenses to view category rankings.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categoryBreakdown.entries.map((entry) => {
              const meta = CATEGORIES[entry.category];
              return (
                <div
                  key={entry.category}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#181B23] border border-slate-200/70 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${meta.surfaceClass} ${meta.textClass}`}>
                        <CategoryIcon category={entry.category} className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-semibold">{meta.label}</span>
                    </div>
                    <span className="text-sm font-bold font-mono-num">
                      {formatMoney(entry.amount, currency)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200/80 dark:bg-[#232734] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, entry.pct)}%`, backgroundColor: meta.color }}
                    />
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
