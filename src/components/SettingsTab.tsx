import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  Copy,
  Database,
  Download,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  Vibrate,
  Volume2,
} from 'lucide-react';
import {
  CURRENCIES,
  CurrencyCode,
  ThemePreference,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/expense';
import { EXPO_SDK58_FILES } from '../data/expoSdk58Template';
import { HapticStyle, triggerHaptic } from '../utils/haptics';
import { HapticButton } from './HapticButton';

interface SettingsTabProps {
  profile: UserProfile;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  isCloudMode: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateProfile: (
    patch: Partial<{
      displayName: string;
      currency: CurrencyCode;
      monthlyIncomeTarget: number;
      themePreference: ThemePreference;
      hapticsEnabled: boolean;
      hapticSoundEnabled: boolean;
    }>
  ) => Promise<void>;
  onLoadDemoData: () => Promise<void>;
}

const HAPTIC_SAMPLES: { style: HapticStyle; label: string }[] = [
  { style: 'selection', label: 'Selection' },
  { style: 'light', label: 'Light' },
  { style: 'medium', label: 'Medium' },
  { style: 'heavy', label: 'Heavy' },
  { style: 'success', label: 'Success' },
  { style: 'warning', label: 'Warning' },
  { style: 'error', label: 'Error' },
];

export const SettingsTab: React.FC<SettingsTabProps> = ({
  profile,
  user,
  authBusy,
  authError,
  isCloudMode,
  onSignIn,
  onSignOut,
  onUpdateProfile,
  onLoadDemoData,
}) => {
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [incomeInput, setIncomeInput] = useState(String(profile.monthlyIncomeTarget));
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [savedFlag, setSavedFlag] = useState(false);

  const activeFile = EXPO_SDK58_FILES[selectedFileIndex] || EXPO_SDK58_FILES[0];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopiedPath(activeFile.path);
      triggerHaptic('success');
      setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      triggerHaptic('error');
    }
  };

  const handleDownloadBundle = () => {
    const bundle = {
      expoSdk: '58.0.0',
      appName: 'Kova',
      files: EXPO_SDK58_FILES.map(({ path, code }) => ({ path, code })),
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kova-expo-sdk58-project.json';
    a.click();
    URL.revokeObjectURL(url);
    triggerHaptic('success');
  };

  const handleSaveLedgerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      displayName: nameInput.trim() || 'Personal Ledger',
      monthlyIncomeTarget: Number(incomeInput) || 0,
    });
    triggerHaptic('success');
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Account, Theme, Currency, Haptics */}
        <div className="lg:col-span-5 space-y-6">
          {/* Cloud Sync & Auth */}
          <section className="rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold tracking-tight">Cloud Sync</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isCloudMode
                      ? `Synced as ${user?.email || 'Google Account'}`
                      : 'Local device storage · Sign in to sync across devices'}
                  </p>
                </div>
              </div>
            </div>

            {authError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{authError}</p>
            )}

            <div className="flex flex-wrap gap-2.5">
              {isCloudMode ? (
                <HapticButton
                  haptic="medium"
                  disabled={authBusy}
                  onClick={onSignOut}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1D212C] text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </HapticButton>
              ) : (
                <HapticButton
                  haptic="medium"
                  disabled={authBusy}
                  onClick={onSignIn}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  {authBusy ? 'Connecting...' : 'Sign in with Google'}
                </HapticButton>
              )}

              <HapticButton
                haptic="light"
                onClick={onLoadDemoData}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#181B23]"
              >
                <Database className="w-3.5 h-3.5" />
                Load Sample Entries
              </HapticButton>
            </div>
          </section>

          {/* Theme & Currency Preferences */}
          <section className="rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold tracking-tight mb-1">Appearance</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                Supports light, OLED dark, and system automatic mode
              </p>
              <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-[#181B23]">
                {(
                  [
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'dark', label: 'Dark', icon: Moon },
                    { id: 'system', label: 'System', icon: Monitor },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = profile.themePreference === item.id;
                  return (
                    <HapticButton
                      key={item.id}
                      haptic="selection"
                      onClick={() => onUpdateProfile({ themePreference: item.id })}
                      className={`min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-white dark:bg-[#262A36] text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {item.label}
                    </HapticButton>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSaveLedgerProfile} className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Ledger Name
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.displayNameMax}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Currency
                  </label>
                  <select
                    value={profile.currency}
                    onChange={(e) =>
                      onUpdateProfile({ currency: e.target.value as CurrencyCode })
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 text-xs font-semibold"
                  >
                    {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                      <option key={code} value={code}>
                        {CURRENCIES[code].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Monthly Income Target
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={incomeInput}
                    onChange={(e) => setIncomeInput(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#181B23] border border-slate-200 dark:border-slate-800 text-sm font-mono-num"
                  />
                </div>
              </div>

              <HapticButton
                type="submit"
                haptic="success"
                className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                {savedFlag ? <Check className="w-4 h-4" /> : null}
                {savedFlag ? 'Preferences Saved' : 'Save Ledger Settings'}
              </HapticButton>
            </form>
          </section>

          {/* Haptics Feedback Engine */}
          <section className="rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold tracking-tight">Haptics & Tactile Engine</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Every button triggers vibration & subtle tactile feedback
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Vibrate className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium">Device Vibration</span>
                </div>
                <HapticButton
                  haptic="medium"
                  role="switch"
                  aria-checked={profile.hapticsEnabled}
                  onClick={() =>
                    onUpdateProfile({ hapticsEnabled: !profile.hapticsEnabled })
                  }
                  className={`w-12 h-7 min-h-[28px] rounded-full p-1 transition-colors flex items-center ${
                    profile.hapticsEnabled
                      ? 'bg-emerald-600 justify-end'
                      : 'bg-slate-300 dark:bg-slate-700 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                </HapticButton>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Volume2 className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium">Tactile Sound Click</span>
                </div>
                <HapticButton
                  haptic="medium"
                  role="switch"
                  aria-checked={profile.hapticSoundEnabled}
                  onClick={() =>
                    onUpdateProfile({ hapticSoundEnabled: !profile.hapticSoundEnabled })
                  }
                  className={`w-12 h-7 min-h-[28px] rounded-full p-1 transition-colors flex items-center ${
                    profile.hapticSoundEnabled
                      ? 'bg-emerald-600 justify-end'
                      : 'bg-slate-300 dark:bg-slate-700 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                </HapticButton>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Test Haptic Feedback Patterns
              </p>
              <div className="flex flex-wrap gap-2">
                {HAPTIC_SAMPLES.map((s) => (
                  <HapticButton
                    key={s.style}
                    haptic={s.style}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-[#1D212C] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#252A38]"
                  >
                    {s.label}
                  </HapticButton>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Expo React Native SDK 58 Project Exporter */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#13151B] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold tracking-tight">
                  Expo React Native SDK 58 Source
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Native floating glass tab bar, expo-haptics, and automatic dark mode
                </p>
              </div>
            </div>

            <HapticButton
              haptic="medium"
              onClick={handleDownloadBundle}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export Project JSON
            </HapticButton>
          </div>

          {/* File Selector Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {EXPO_SDK58_FILES.map((file, idx) => {
              const active = idx === selectedFileIndex;
              return (
                <HapticButton
                  key={file.path}
                  haptic="selection"
                  onClick={() => setSelectedFileIndex(idx)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-mono whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-semibold'
                      : 'bg-slate-100 dark:bg-[#1A1D26] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {file.label}
                </HapticButton>
              );
            })}
          </div>

          {/* Code Viewer */}
          <div className="rounded-2xl bg-[#0D1017] text-slate-100 border border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-[#131722]">
              <span className="text-xs font-mono text-slate-400">{activeFile.path}</span>
              <HapticButton
                haptic="light"
                onClick={handleCopyCode}
                className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5"
              >
                {copiedPath === activeFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy File
                  </>
                )}
              </HapticButton>
            </div>
            <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto max-h-[520px] text-slate-200">
              <code>{activeFile.code}</code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
};
