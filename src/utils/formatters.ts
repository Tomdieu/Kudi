import { CURRENCIES, CurrencyCode, TransactionRecord } from '../types/expense';

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  options?: { signed?: boolean; compact?: boolean }
): string {
  const meta = CURRENCIES[currency] || CURRENCIES.USD;
  const abs = Math.abs(amount);

  if (options?.compact && abs >= 1000) {
    const formatted = new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(abs);
    const sign = options.signed ? (amount >= 0 ? '+' : '-') : amount < 0 ? '-' : '';
    return `${sign}${meta.symbol}${formatted}`;
  }

  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(abs);

  const sign = options?.signed ? (amount >= 0 ? '+' : '-') : amount < 0 ? '-' : '';
  return `${sign}${meta.symbol}${formatted}`;
}

export function getMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return getMonthKey(d);
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatShortDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysAgoISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function exportTransactionsToCSV(
  transactions: TransactionRecord[],
  currency: CurrencyCode
): string {
  const headers = ['Date', 'Title', 'Type', 'Category', 'Account', 'Amount', 'Currency', 'Recurring', 'Interval', 'Notes'];
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows = transactions.map((tx) =>
    [
      tx.date,
      escape(tx.title),
      tx.type,
      tx.category,
      tx.account,
      tx.type === 'expense' ? (-tx.amount).toFixed(2) : tx.amount.toFixed(2),
      currency,
      tx.isRecurring ? 'Yes' : 'No',
      tx.recurrenceInterval,
      escape(tx.notes || ''),
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
