import React, { useMemo, useState } from 'react';
import { Download, Plus, Repeat, Search, X } from 'lucide-react';
import {
  ACCOUNTS,
  AccountType,
  CATEGORIES,
  CategoryId,
  CurrencyCode,
  TransactionRecord,
} from '../types/expense';
import {
  exportTransactionsToCSV,
  formatMoney,
  formatShortDate,
} from '../utils/formatters';
import { HapticButton } from './HapticButton';
import { CategoryIcon } from './CategoryIcon';

interface ActivityTabProps {
  monthKey: string;
  currency: CurrencyCode;
  transactions: TransactionRecord[];
  onEditTransaction: (tx: TransactionRecord) => void;
  onOpenNewModal: () => void;
}

export const ActivityTab: React.FC<ActivityTabProps> = ({
  monthKey,
  currency,
  transactions,
  onEditTransaction,
  onOpenNewModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'all'>('all');
  const [accountFilter, setAccountFilter] = useState<AccountType | 'all'>('all');
  const [scopeAllMonths, setScopeAllMonths] = useState(false);
  const [recurringOnly, setRecurringOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'date_desc' | 'amount_desc' | 'amount_asc'>('date_desc');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (!scopeAllMonths && !tx.date.startsWith(monthKey)) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (accountFilter !== 'all' && tx.account !== accountFilter) return false;
      if (recurringOnly && !tx.isRecurring) return false;
      if (q) {
        const hay = `${tx.title} ${tx.notes} ${CATEGORIES[tx.category]?.label || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'amount_desc') {
      return [...list].sort((a, b) => b.amount - a.amount);
    }
    if (sortBy === 'amount_asc') {
      return [...list].sort((a, b) => a.amount - b.amount);
    }
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }, [
    transactions,
    monthKey,
    scopeAllMonths,
    typeFilter,
    categoryFilter,
    accountFilter,
    recurringOnly,
    searchQuery,
    sortBy,
  ]);

  const summary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') totalIn += tx.amount;
      else totalOut += tx.amount;
    }
    return { totalIn, totalOut, count: filtered.length };
  }, [filtered]);

  const handleDownloadCSV = () => {
    const csv = exportTransactionsToCSV(filtered, currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kova-ledger-${scopeAllMonths ? 'all' : monthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Search & Controls Card */}
      <section className="rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Transaction Ledger</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {summary.count} entries · In {formatMoney(summary.totalIn, currency)} · Out{' '}
              {formatMoney(summary.totalOut, currency)}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <HapticButton
              haptic="light"
              onClick={handleDownloadCSV}
              disabled={filtered.length === 0}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#1D212C] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </HapticButton>
            <HapticButton
              haptic="medium"
              onClick={onOpenNewModal}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Entry
            </HapticButton>
          </div>
        </div>

        {/* Search Input + Type Segmented Control */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search merchant, category, or note..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
            />
            {searchQuery && (
              <HapticButton
                haptic="light"
                showRipple={false}
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </HapticButton>
            )}
          </div>

          <div className="md:col-span-4 grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#181B23]">
            {(['all', 'expense', 'income'] as const).map((t) => (
              <HapticButton
                key={t}
                haptic="selection"
                onClick={() => setTypeFilter(t)}
                className={`min-h-[38px] rounded-lg text-xs font-semibold capitalize transition-colors ${
                  typeFilter === t
                    ? 'bg-white dark:bg-[#262A36] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t}
              </HapticButton>
            ))}
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Sort transactions"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
            >
              <option value="date_desc">Newest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>
        </div>

        {/* Secondary Interactive Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CategoryId | 'all')}
            className="min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Categories</option>
            {Object.values(CATEGORIES).map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by account"
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value as AccountType | 'all')}
            className="min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Accounts</option>
            {(Object.keys(ACCOUNTS) as AccountType[]).map((acc) => (
              <option key={acc} value={acc}>
                {ACCOUNTS[acc].label}
              </option>
            ))}
          </select>

          <HapticButton
            haptic="selection"
            onClick={() => setRecurringOnly((v) => !v)}
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
              recurringOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-slate-50 dark:bg-[#181B23] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
            Recurring Only
          </HapticButton>

          <HapticButton
            haptic="selection"
            onClick={() => setScopeAllMonths((v) => !v)}
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold ${
              scopeAllMonths
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                : 'bg-slate-50 dark:bg-[#181B23] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {scopeAllMonths ? 'Showing All Months' : 'Current Month Only'}
          </HapticButton>
        </div>
      </section>

      {/* Ledger Rows */}
      <section className="rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6">
        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No matching transactions found.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filtered.map((tx) => {
              const cat = CATEGORIES[tx.category] || CATEGORIES.other;
              return (
                <HapticButton
                  key={tx.id}
                  haptic="light"
                  showRipple={false}
                  onClick={() => onEditTransaction(tx)}
                  className="w-full min-h-[64px] py-3 px-2.5 -mx-2.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-[#181B23] flex items-center justify-between gap-4 text-left"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cat.surfaceClass} ${cat.textClass}`}>
                      <CategoryIcon category={tx.category} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {tx.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {cat.label} · {ACCOUNTS[tx.account].short} · {formatShortDate(tx.date)}
                        {tx.isRecurring ? ` · ${tx.recurrenceInterval}` : ''}
                        {tx.notes ? ` · ${tx.notes}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-sm font-bold font-mono-num ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatMoney(tx.amount, currency)}
                    </span>
                  </div>
                </HapticButton>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
