import React from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  LayoutGrid,
  ListOrdered,
  PiggyBank,
  Plus,
  Settings,
} from 'lucide-react';
import { AppTab } from '../types/expense';
import { HapticButton } from './HapticButton';

interface FloatingBottomTabBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onQuickAdd: () => void;
}

const TABS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'activity', label: 'Activity', icon: ListOrdered },
  { id: 'budgets', label: 'Budgets', icon: PiggyBank },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const FloatingBottomTabBar: React.FC<FloatingBottomTabBarProps> = ({
  activeTab,
  onSelectTab,
  onQuickAdd,
}) => {
  return (
    <div className="fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-lg pointer-events-none">
      <div className="flex items-center gap-2.5 pointer-events-auto">
        <nav
          aria-label="Primary bottom navigation"
          className="flex-1 grid grid-cols-5 items-center p-1.5 rounded-[26px] bg-white/85 dark:bg-[#13151B]/88 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 shadow-[0_12px_36px_-8px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_40px_-8px_rgba(0,0,0,0.65)]"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <HapticButton
                key={tab.id}
                haptic={isActive ? 'light' : 'selection'}
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[46px] py-1.5 px-1 rounded-[20px] transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="floating-native-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-[20px] bg-emerald-500/12 dark:bg-emerald-400/15"
                  />
                )}
                <Icon className="relative z-10 w-[19px] h-[19px]" />
                <span className="relative z-10 text-[10px] font-semibold tracking-tight mt-0.5 leading-none">
                  {tab.label}
                </span>
              </HapticButton>
            );
          })}
        </nav>

        <HapticButton
          haptic="medium"
          onClick={onQuickAdd}
          aria-label="Add transaction"
          className="w-[54px] h-[54px] shrink-0 rounded-full bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 flex items-center justify-center shadow-[0_10px_28px_-6px_rgba(15,23,42,0.35)] dark:shadow-[0_10px_28px_-6px_rgba(16,185,129,0.45)] hover:opacity-95"
        >
          <Plus className="w-6 h-6 stroke-[2.4]" />
        </HapticButton>
      </div>
    </div>
  );
};
