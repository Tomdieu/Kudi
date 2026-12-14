import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  LogIn,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingBottomTabBar } from './components/FloatingBottomTabBar';
import { HapticButton } from './components/HapticButton';
import { OverviewTab } from './components/OverviewTab';
import { ActivityTab } from './components/ActivityTab';
import { BudgetsTab } from './components/BudgetsTab';
import { AnalyticsTab } from './components/AnalyticsTab';
import { SettingsTab } from './components/SettingsTab';
import { TransactionModal } from './components/TransactionModal';
import { useExpenseStore } from './hooks/useExpenseStore';
import { AppTab, TransactionRecord, TransactionType } from './types/expense';
import { formatMonthLabel, getMonthKey, getTodayISO, shiftMonthKey } from './utils/formatters';

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'activity', label: 'Activity' },
  { id: 'budgets', label: 'Budgets' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'settings', label: 'Expo & Settings' },
];

function ExpenseTrackerShell() {
  const store = useExpenseStore();
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [monthKey, setMonthKey] = useState(() => getMonthKey());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [defaultModalType, setDefaultModalType] = useState<TransactionType>('expense');

  const isCurrentlyDark = useMemo(() => {
    if (store.profile.themePreference === 'dark') return true;
    if (store.profile.themePreference === 'light') return false;
    if (typeof window !== 'undefined') {
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    }
    return false;
  }, [store.profile.themePreference]);

  const openNewTransaction = (type: TransactionType = 'expense') => {
    setEditingTx(null);
    setDefaultModalType(type);
    setModalOpen(true);
  };

  const openEditTransaction = (tx: TransactionRecord) => {
    setEditingTx(tx);
    setDefaultModalType(tx.type);
    setModalOpen(true);
  };

  const handleQuickPreset = async (preset: {
    title: string;
    amount: number;
    category: TransactionRecord['category'];
    type: TransactionRecord['type'];
  }) => {
    const today = getTodayISO();
    const targetDate = today.startsWith(monthKey) ? today : `${monthKey}-15`;
    await store.addTransaction({
      type: preset.type,
      amount: preset.amount,
      title: preset.title,
      category: preset.category,
      account: 'credit',
      date: targetDate,
      notes: 'Quick haptic entry',
      isRecurring: false,
      recurrenceInterval: 'none',
    });
  };

  const toggleQuickTheme = () => {
    store.updateProfile({
      themePreference: isCurrentlyDark ? 'light' : 'dark',
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#090A0E] text-slate-900 dark:text-slate-100 pb-28">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#090A0E]/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-lg font-extrabold font-display tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Kova
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <HapticButton
                  key={item.id}
                  haptic="selection"
                  showRipple={false}
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[40px] px-1 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-slate-900 dark:text-white font-semibold underline decoration-emerald-500 decoration-2 underline-offset-8'
                      : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </HapticButton>
              );
            })}
          </nav>

          <div className="shrink-0">
            <HapticButton
              haptic="medium"
              onClick={() => openNewTransaction('expense')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              New Entry
            </HapticButton>
          </div>
        </div>
      </header>

      {/* Workspace Toolbar: Month Navigation, Theme Switch & Cloud Sync */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-1">
            <HapticButton
              haptic="selection"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
              aria-label="Previous month"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E222D]"
            >
              <ChevronLeft className="w-4 h-4" />
            </HapticButton>
            <span className="px-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
              {formatMonthLabel(monthKey)}
            </span>
            <HapticButton
              haptic="selection"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
              aria-label="Next month"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E222D]"
            >
              <ChevronRight className="w-4 h-4" />
            </HapticButton>
          </div>

          <div className="flex items-center gap-2">
            <HapticButton
              haptic="light"
              onClick={toggleQuickTheme}
              aria-label="Toggle dark mode"
              className="min-h-[44px] px-3.5 rounded-2xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 whitespace-nowrap"
            >
              {isCurrentlyDark ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline">Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-600" />
                  <span className="hidden sm:inline">Dark Mode</span>
                </>
              )}
            </HapticButton>

            {store.isCloudMode ? (
              <HapticButton
                haptic="light"
                onClick={() => setActiveTab('settings')}
                className="min-h-[44px] px-3.5 rounded-2xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2 whitespace-nowrap"
              >
                <Cloud className="w-4 h-4" />
                <span>{store.syncing ? 'Syncing...' : 'Cloud Synced'}</span>
              </HapticButton>
            ) : (
              <HapticButton
                haptic="medium"
                disabled={store.authBusy}
                onClick={store.signInWithGoogle}
                className="min-h-[44px] px-3.5 rounded-2xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 whitespace-nowrap"
              >
                <LogIn className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{store.authBusy ? 'Signing in...' : 'Sync with Google'}</span>
              </HapticButton>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'overview' && (
              <OverviewTab
                monthKey={monthKey}
                currency={store.profile.currency}
                monthlyIncomeTarget={store.profile.monthlyIncomeTarget}
                transactions={store.transactions}
                budgets={store.budgets}
                goals={store.goals}
                onQuickPreset={handleQuickPreset}
                onEditTransaction={openEditTransaction}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenNewModal={openNewTransaction}
              />
            )}

            {activeTab === 'activity' && (
              <ActivityTab
                monthKey={monthKey}
                currency={store.profile.currency}
                transactions={store.transactions}
                onEditTransaction={openEditTransaction}
                onOpenNewModal={() => openNewTransaction('expense')}
              />
            )}

            {activeTab === 'budgets' && (
              <BudgetsTab
                monthKey={monthKey}
                currency={store.profile.currency}
                transactions={store.transactions}
                budgets={store.budgets}
                goals={store.goals}
                onUpsertBudget={store.upsertBudget}
                onDeleteBudget={store.deleteBudget}
                onAddGoal={store.addGoal}
                onAdjustGoal={store.adjustGoalBalance}
                onDeleteGoal={store.deleteGoal}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsTab
                monthKey={monthKey}
                currency={store.profile.currency}
                transactions={store.transactions}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsTab
                profile={store.profile}
                user={store.user}
                authBusy={store.authBusy}
                authError={store.authError}
                isCloudMode={store.isCloudMode}
                onSignIn={store.signInWithGoogle}
                onSignOut={store.signOutUser}
                onUpdateProfile={store.updateProfile}
                onLoadDemoData={store.loadDemoDataset}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Floating Native Bottom Tab Bar with Integrated Quick-Add FAB */}
      <FloatingBottomTabBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickAdd={() => openNewTransaction('expense')}
      />

      {/* Create / Edit Transaction Sheet */}
      <TransactionModal
        open={modalOpen}
        currency={store.profile.currency}
        initialTransaction={editingTx}
        defaultType={defaultModalType}
        onClose={() => setModalOpen(false)}
        onSave={async (data) => {
          if (editingTx) {
            await store.updateTransaction(editingTx.id, data);
          } else {
            await store.addTransaction(data);
          }
        }}
        onDelete={store.deleteTransaction}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ExpenseTrackerShell />
    </ErrorBoundary>
  );
}
