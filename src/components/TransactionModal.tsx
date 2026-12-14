import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Delete,
  Repeat,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACCOUNTS,
  AccountType,
  CATEGORIES,
  CategoryId,
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  RecurrenceInterval,
  TransactionRecord,
  TransactionType,
  VALIDATION_LIMITS,
} from '../types/expense';
import { getTodayISO } from '../utils/formatters';
import { HapticButton } from './HapticButton';
import { CategoryIcon } from './CategoryIcon';

interface TransactionModalProps {
  open: boolean;
  currency: CurrencyCode;
  initialTransaction?: TransactionRecord | null;
  defaultType?: TransactionType;
  onClose: () => void;
  onSave: (data: {
    type: TransactionType;
    amount: number;
    title: string;
    category: CategoryId;
    account: AccountType;
    date: string;
    notes: string;
    isRecurring: boolean;
    recurrenceInterval: RecurrenceInterval;
  }) => Promise<void> | void;
  onDelete?: (id: string) => Promise<void> | void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'] as const;

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  currency,
  initialTransaction,
  defaultType = 'expense',
  onClose,
  onSave,
  onDelete,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('0');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');
  const [account, setAccount] = useState<AccountType>('credit');
  const [date, setDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceInterval, setRecurrenceInterval] = useState<RecurrenceInterval>('monthly');
  const [showKeypad, setShowKeypad] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setSaving(false);

    if (initialTransaction) {
      setType(initialTransaction.type);
      setAmountStr(String(initialTransaction.amount));
      setTitle(initialTransaction.title);
      setCategory(initialTransaction.category);
      setAccount(initialTransaction.account);
      setDate(initialTransaction.date);
      setNotes(initialTransaction.notes || '');
      setIsRecurring(initialTransaction.isRecurring);
      setRecurrenceInterval(
        initialTransaction.recurrenceInterval === 'none'
          ? 'monthly'
          : initialTransaction.recurrenceInterval
      );
      setShowKeypad(false);
    } else {
      setType(defaultType);
      setAmountStr('');
      setTitle('');
      setCategory(defaultType === 'income' ? 'salary' : 'food');
      setAccount(defaultType === 'income' ? 'checking' : 'credit');
      setDate(getTodayISO());
      setNotes('');
      setIsRecurring(false);
      setRecurrenceInterval('monthly');
      setShowKeypad(false);
    }
  }, [open, initialTransaction, defaultType]);

  const categoriesList = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const currencyMeta = CURRENCIES[currency] || CURRENCIES.USD;

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    if (nextType === 'income' && EXPENSE_CATEGORIES.includes(category as never)) {
      setCategory('salary');
    } else if (nextType === 'expense' && INCOME_CATEGORIES.includes(category as never)) {
      setCategory('food');
    }
  };

  const handleKeypadTap = (key: (typeof KEYPAD_KEYS)[number]) => {
    if (key === 'back') {
      setAmountStr((prev) => prev.slice(0, -1));
      return;
    }
    setAmountStr((prev) => {
      if (key === '.') {
        if (prev.includes('.')) return prev;
        return prev === '' ? '0.' : `${prev}.`;
      }
      if (prev === '0') return key;
      const parts = prev.split('.');
      if (parts[1] && parts[1].length >= 2) return prev;
      if (prev.length >= 10) return prev;
      return prev + key;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amountStr);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMsg('Please enter an amount greater than zero.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('Please enter a merchant or description.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        type,
        amount: numericAmount,
        title: title.trim(),
        category,
        account,
        date,
        notes: notes.trim(),
        isRecurring,
        recurrenceInterval: isRecurring ? recurrenceInterval : 'none',
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%', opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 30, stiffness: 360 }}
            className="relative z-10 w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800/80">
              <h2 className="text-base font-bold tracking-tight">
                {initialTransaction ? 'Edit Transaction' : 'New Transaction'}
              </h2>
              <div className="flex items-center gap-2">
                {initialTransaction && onDelete && (
                  <HapticButton
                    haptic="warning"
                    onClick={async () => {
                      await onDelete(initialTransaction.id);
                      onClose();
                    }}
                    aria-label="Delete transaction"
                    className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </HapticButton>
                )}
                <HapticButton
                  haptic="light"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </HapticButton>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
              {/* Type Segmented Switch */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-[#1B1E27]">
                {(['expense', 'income'] as const).map((t) => {
                  const active = type === t;
                  return (
                    <HapticButton
                      key={t}
                      haptic="selection"
                      onClick={() => handleTypeSwitch(t)}
                      className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
                        active
                          ? t === 'expense'
                            ? 'bg-white dark:bg-[#262A36] text-rose-600 dark:text-rose-400 shadow-sm'
                            : 'bg-white dark:bg-[#262A36] text-emerald-600 dark:text-emerald-400 shadow-sm'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {t === 'expense' ? 'Expense' : 'Income'}
                    </HapticButton>
                  );
                })}
              </div>

              {/* Amount Input + Tactile Keypad Toggle */}
              <div className="rounded-2xl bg-slate-50 dark:bg-[#181B23] border border-slate-200/80 dark:border-slate-800 p-4">
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="tx-amount" className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Amount ({currency})
                  </label>
                  <HapticButton
                    haptic="light"
                    onClick={() => setShowKeypad((v) => !v)}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                  >
                    {showKeypad ? 'Hide Keypad' : 'Tactile Keypad'}
                  </HapticButton>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-slate-400 dark:text-slate-500">
                    {currencyMeta.symbol}
                  </span>
                  <input
                    id="tx-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={VALIDATION_LIMITS.amountMax}
                    inputMode="decimal"
                    placeholder="0.00"
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    className="w-full bg-transparent text-3xl font-bold font-mono-num tracking-tight text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                {showKeypad && (
                  <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                    {KEYPAD_KEYS.map((key) => (
                      <HapticButton
                        key={key}
                        haptic={key === 'back' ? 'medium' : 'light'}
                        onClick={() => handleKeypadTap(key)}
                        className="min-h-[46px] rounded-xl bg-white dark:bg-[#222631] border border-slate-200/70 dark:border-slate-700/70 text-base font-semibold font-mono-num text-slate-900 dark:text-slate-100 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-[#2A2F3D]"
                      >
                        {key === 'back' ? <Delete className="w-4 h-4" /> : key}
                      </HapticButton>
                    ))}
                  </div>
                )}
              </div>

              {/* Title & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="tx-title" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    Merchant or Description
                  </label>
                  <input
                    id="tx-title"
                    type="text"
                    maxLength={VALIDATION_LIMITS.titleMax}
                    placeholder="e.g., Trader Joe's, Monthly Rent"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                  />
                </div>
                <div>
                  <label htmlFor="tx-date" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    Date
                  </label>
                  <input
                    id="tx-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                  />
                </div>
              </div>

              {/* Categories Grid */}
              <div>
                <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Category
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {categoriesList.map((catId) => {
                    const meta = CATEGORIES[catId];
                    const selected = category === catId;
                    return (
                      <HapticButton
                        key={catId}
                        haptic="selection"
                        onClick={() => setCategory(catId)}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left flex items-center gap-2 transition-colors ${
                          selected
                            ? 'bg-slate-900 dark:bg-emerald-500/15 border-slate-900 dark:border-emerald-500/60 text-white dark:text-emerald-300'
                            : 'bg-slate-50 dark:bg-[#181B23] border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E222D]'
                        }`}
                      >
                        <CategoryIcon category={catId} className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-medium truncate">{meta.label}</span>
                      </HapticButton>
                    );
                  })}
                </div>
              </div>

              {/* Account Selector */}
              <div>
                <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Payment Account
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {(Object.keys(ACCOUNTS) as AccountType[]).map((acc) => {
                    const active = account === acc;
                    return (
                      <HapticButton
                        key={acc}
                        haptic="selection"
                        onClick={() => setAccount(acc)}
                        className={`min-h-[44px] px-2 rounded-xl border text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 dark:bg-[#181B23] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {ACCOUNTS[acc].short}
                      </HapticButton>
                    );
                  })}
                </div>
              </div>

              {/* Recurring Toggle */}
              <div className="rounded-2xl bg-slate-50 dark:bg-[#181B23] border border-slate-200/80 dark:border-slate-800 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Repeat className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <div>
                      <p className="text-sm font-medium">Recurring Entry</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Track subscriptions, rent, or regular payroll
                      </p>
                    </div>
                  </div>
                  <HapticButton
                    haptic="medium"
                    role="switch"
                    aria-checked={isRecurring}
                    onClick={() => setIsRecurring((r) => !r)}
                    className={`w-12 h-7 min-h-[28px] rounded-full p-1 transition-colors flex items-center ${
                      isRecurring
                        ? 'bg-emerald-600 justify-end'
                        : 'bg-slate-300 dark:bg-slate-700 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                  </HapticButton>
                </div>

                {isRecurring && (
                  <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800">
                    {(['weekly', 'monthly', 'yearly'] as const).map((interval) => (
                      <HapticButton
                        key={interval}
                        haptic="selection"
                        onClick={() => setRecurrenceInterval(interval)}
                        className={`min-h-[40px] rounded-xl text-xs font-semibold capitalize ${
                          recurrenceInterval === interval
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                            : 'bg-white dark:bg-[#222631] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {interval}
                      </HapticButton>
                    ))}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div>
                <label htmlFor="tx-notes" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Notes (Optional)
                </label>
                <input
                  id="tx-notes"
                  type="text"
                  maxLength={VALIDATION_LIMITS.notesMax}
                  placeholder="Receipt reference, split details, or memo"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errorMsg}
                </p>
              )}

              <div className="pt-2 pb-safe">
                <HapticButton
                  type="submit"
                  haptic="success"
                  disabled={saving}
                  className="w-full min-h-[48px] rounded-2xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-slate-900/10"
                >
                  <Check className="w-4 h-4" />
                  {saving ? 'Saving...' : initialTransaction ? 'Save Changes' : 'Add Transaction'}
                </HapticButton>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
