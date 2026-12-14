import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  AccountType,
  BudgetRecord,
  CategoryId,
  CurrencyCode,
  ExpenseCategoryId,
  GoalAccent,
  RecurrenceInterval,
  SavingsGoalRecord,
  ThemePreference,
  TransactionRecord,
  TransactionType,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/expense';
import {
  buildDemoBudgets,
  buildDemoGoals,
  buildDemoTransactions,
  DEFAULT_LOCAL_PROFILE,
} from '../data/demoData';
import { setHapticPreferences, triggerHaptic } from '../utils/haptics';

const STORAGE_KEYS = {
  profile: 'kova_profile_v1',
  transactions: 'kova_transactions_v1',
  budgets: 'kova_budgets_v1',
  goals: 'kova_goals_v1',
};

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function clampAmount(val: number, allowZero = false): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return allowZero ? 0 : 1;
  const min = allowZero ? 0 : 0.01;
  return Math.min(VALIDATION_LIMITS.amountMax, Math.max(min, Math.round(num * 100) / 100));
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useExpenseStore() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const [localProfile, setLocalProfile] = useState<UserProfile>(() =>
    readStorage<UserProfile>(STORAGE_KEYS.profile, DEFAULT_LOCAL_PROFILE)
  );
  const [localTransactions, setLocalTransactions] = useState<TransactionRecord[]>(() =>
    readStorage<TransactionRecord[]>(STORAGE_KEYS.transactions, buildDemoTransactions('local-user'))
  );
  const [localBudgets, setLocalBudgets] = useState<BudgetRecord[]>(() =>
    readStorage<BudgetRecord[]>(STORAGE_KEYS.budgets, buildDemoBudgets('local-user'))
  );
  const [localGoals, setLocalGoals] = useState<SavingsGoalRecord[]>(() =>
    readStorage<SavingsGoalRecord[]>(STORAGE_KEYS.goals, buildDemoGoals('local-user'))
  );

  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudTransactions, setCloudTransactions] = useState<TransactionRecord[]>([]);
  const [cloudBudgets, setCloudBudgets] = useState<BudgetRecord[]>([]);
  const [cloudGoals, setCloudGoals] = useState<SavingsGoalRecord[]>([]);

  // Persist local mode state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(localProfile));
    } catch {
      // Ignore quota errors
    }
  }, [localProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(localTransactions));
    } catch {
      // Ignore quota errors
    }
  }, [localTransactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(localBudgets));
    } catch {
      // Ignore quota errors
    }
  }, [localBudgets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.goals, JSON.stringify(localGoals));
    } catch {
      // Ignore quota errors
    }
  }, [localGoals]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  // Initialize user profile doc on sign-in if absent
  useEffect(() => {
    if (!authReady || !uid || !user) return;
    let cancelled = false;

    async function ensureUserDoc() {
      const userRef = doc(db, 'users', uid!);
      try {
        const snap = await getDoc(userRef);
        if (cancelled) return;
        if (snap.exists()) {
          setCloudProfile(snap.data() as UserProfile);
        } else {
          const initialProfile = {
            ownerId: uid!,
            displayName: clampString(user!.displayName || 'Personal Ledger', VALIDATION_LIMITS.displayNameMax) || 'Personal Ledger',
            currency: localProfile.currency,
            monthlyIncomeTarget: clampAmount(localProfile.monthlyIncomeTarget, true),
            themePreference: localProfile.themePreference,
            hapticsEnabled: localProfile.hapticsEnabled,
            hapticSoundEnabled: localProfile.hapticSoundEnabled,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialProfile);
        }
      } catch (error) {
        if (!cancelled) {
          handleFirestoreError(error, OperationType.GET, `users/${uid}`);
        }
      }
    }

    ensureUserDoc();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, uid]);

  // Live Firestore subscriptions when signed in
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudProfile(null);
      setCloudTransactions([]);
      setCloudBudgets([]);
      setCloudGoals([]);
      return;
    }

    setSyncing(true);

    const profileUnsub = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setCloudProfile(snap.data() as UserProfile);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    );

    const txPath = `users/${uid}/transactions`;
    const txQuery = query(
      collection(db, 'users', uid, 'transactions'),
      where('ownerId', '==', uid),
      limit(250)
    );
    const txUnsub = onSnapshot(
      txQuery,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<TransactionRecord, 'id'>),
          id: d.id,
        }));
        setCloudTransactions(items);
        setSyncing(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, txPath);
      }
    );

    const budgetPath = `users/${uid}/budgets`;
    const budgetQuery = query(
      collection(db, 'users', uid, 'budgets'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const budgetUnsub = onSnapshot(
      budgetQuery,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<BudgetRecord, 'id'>),
          id: d.id,
        }));
        setCloudBudgets(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, budgetPath);
      }
    );

    const goalPath = `users/${uid}/goals`;
    const goalQuery = query(
      collection(db, 'users', uid, 'goals'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const goalUnsub = onSnapshot(
      goalQuery,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<SavingsGoalRecord, 'id'>),
          id: d.id,
        }));
        setCloudGoals(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, goalPath);
      }
    );

    return () => {
      profileUnsub();
      txUnsub();
      budgetUnsub();
      goalUnsub();
    };
  }, [authReady, uid]);

  const profile = uid && cloudProfile ? cloudProfile : localProfile;

  const transactions = useMemo(() => {
    const source = uid ? cloudTransactions : localTransactions;
    return [...source].sort((a, b) => b.date.localeCompare(a.date));
  }, [uid, cloudTransactions, localTransactions]);

  const budgets = uid ? cloudBudgets : localBudgets;
  const goals = uid ? cloudGoals : localGoals;

  // Apply theme preference to <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = (pref: ThemePreference) => {
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = pref === 'dark' || (pref === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    apply(profile.themePreference);

    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const listener = () => apply(profile.themePreference);
    media?.addEventListener?.('change', listener);
    return () => media?.removeEventListener?.('change', listener);
  }, [profile.themePreference]);

  // Apply haptic settings
  useEffect(() => {
    setHapticPreferences(profile.hapticsEnabled, profile.hapticSoundEnabled);
  }, [profile.hapticsEnabled, profile.hapticSoundEnabled]);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      triggerHaptic('success');
    } catch (error) {
      triggerHaptic('error');
      const msg = error instanceof Error ? error.message : 'Unable to sign in with Google.';
      setAuthError(msg);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      triggerHaptic('medium');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const updateProfile = useCallback(
    async (
      patch: Partial<{
        displayName: string;
        currency: CurrencyCode;
        monthlyIncomeTarget: number;
        themePreference: ThemePreference;
        hapticsEnabled: boolean;
        hapticSoundEnabled: boolean;
      }>
    ) => {
      const sanitized: Record<string, unknown> = {};
      if (patch.displayName !== undefined) {
        sanitized.displayName =
          clampString(patch.displayName, VALIDATION_LIMITS.displayNameMax) || 'Personal Ledger';
      }
      if (patch.currency !== undefined) sanitized.currency = patch.currency;
      if (patch.monthlyIncomeTarget !== undefined) {
        sanitized.monthlyIncomeTarget = clampAmount(patch.monthlyIncomeTarget, true);
      }
      if (patch.themePreference !== undefined) sanitized.themePreference = patch.themePreference;
      if (patch.hapticsEnabled !== undefined) sanitized.hapticsEnabled = patch.hapticsEnabled;
      if (patch.hapticSoundEnabled !== undefined) {
        sanitized.hapticSoundEnabled = patch.hapticSoundEnabled;
      }

      if (!uid) {
        setLocalProfile((prev) => ({ ...prev, ...sanitized }));
        return;
      }

      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid]
  );

  const addTransaction = useCallback(
    async (input: {
      type: TransactionType;
      amount: number;
      title: string;
      category: CategoryId;
      account: AccountType;
      date: string;
      notes: string;
      isRecurring: boolean;
      recurrenceInterval: RecurrenceInterval;
    }) => {
      const id = makeSafeId('tx');
      const safeDate = VALIDATION_LIMITS.datePattern.test(input.date)
        ? input.date
        : new Date().toISOString().slice(0, 10);
      const payload = {
        ownerId: uid || 'local-user',
        type: input.type,
        amount: clampAmount(input.amount, false),
        title: clampString(input.title, VALIDATION_LIMITS.titleMax) || 'Untitled Entry',
        category: input.category,
        account: input.account,
        date: safeDate,
        notes: clampString(input.notes, VALIDATION_LIMITS.notesMax),
        isRecurring: Boolean(input.isRecurring),
        recurrenceInterval: input.isRecurring ? input.recurrenceInterval : 'none',
      };

      if (!uid) {
        setLocalTransactions((prev) => [{ id, ...payload }, ...prev]);
        triggerHaptic('success');
        return;
      }

      const path = `users/${uid}/transactions/${id}`;
      try {
        await setDoc(doc(db, 'users', uid, 'transactions', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        triggerHaptic('success');
      } catch (error) {
        triggerHaptic('error');
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid]
  );

  const updateTransaction = useCallback(
    async (
      id: string,
      input: {
        type: TransactionType;
        amount: number;
        title: string;
        category: CategoryId;
        account: AccountType;
        date: string;
        notes: string;
        isRecurring: boolean;
        recurrenceInterval: RecurrenceInterval;
      }
    ) => {
      const safeDate = VALIDATION_LIMITS.datePattern.test(input.date)
        ? input.date
        : new Date().toISOString().slice(0, 10);
      const patch = {
        type: input.type,
        amount: clampAmount(input.amount, false),
        title: clampString(input.title, VALIDATION_LIMITS.titleMax) || 'Untitled Entry',
        category: input.category,
        account: input.account,
        date: safeDate,
        notes: clampString(input.notes, VALIDATION_LIMITS.notesMax),
        isRecurring: Boolean(input.isRecurring),
        recurrenceInterval: input.isRecurring ? input.recurrenceInterval : 'none',
      };

      if (!uid) {
        setLocalTransactions((prev) =>
          prev.map((tx) => (tx.id === id ? { ...tx, ...patch } : tx))
        );
        triggerHaptic('success');
        return;
      }

      const path = `users/${uid}/transactions/${id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'transactions', id), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        triggerHaptic('success');
      } catch (error) {
        triggerHaptic('error');
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      if (!uid) {
        setLocalTransactions((prev) => prev.filter((tx) => tx.id !== id));
        triggerHaptic('warning');
        return;
      }

      const path = `users/${uid}/transactions/${id}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'transactions', id));
        triggerHaptic('warning');
      } catch (error) {
        triggerHaptic('error');
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid]
  );

  const upsertBudget = useCallback(
    async (input: {
      id?: string;
      category: ExpenseCategoryId;
      monthlyLimit: number;
      alertThreshold: number;
    }) => {
      const id = input.id || `budget_${input.category}`;
      const monthlyLimit = clampAmount(input.monthlyLimit, false);
      const alertThreshold = Math.min(100, Math.max(50, Math.round(input.alertThreshold)));

      if (!uid) {
        setLocalBudgets((prev) => {
          const exists = prev.some((b) => b.id === id);
          if (exists) {
            return prev.map((b) =>
              b.id === id
                ? { ...b, category: input.category, monthlyLimit, alertThreshold }
                : b
            );
          }
          return [
            ...prev,
            {
              id,
              ownerId: 'local-user',
              category: input.category,
              monthlyLimit,
              alertThreshold,
            },
          ];
        });
        triggerHaptic('success');
        return;
      }

      const path = `users/${uid}/budgets/${id}`;
      const existing = cloudBudgets.find((b) => b.id === id);
      try {
        if (existing) {
          await updateDoc(doc(db, 'users', uid, 'budgets', id), {
            category: input.category,
            monthlyLimit,
            alertThreshold,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', uid, 'budgets', id), {
            ownerId: uid,
            category: input.category,
            monthlyLimit,
            alertThreshold,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        triggerHaptic('success');
      } catch (error) {
        triggerHaptic('error');
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [uid, cloudBudgets]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      if (!uid) {
        setLocalBudgets((prev) => prev.filter((b) => b.id !== id));
        triggerHaptic('warning');
        return;
      }
      const path = `users/${uid}/budgets/${id}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'budgets', id));
        triggerHaptic('warning');
      } catch (error) {
        triggerHaptic('error');
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid]
  );

  const addGoal = useCallback(
    async (input: {
      name: string;
      targetAmount: number;
      currentAmount: number;
      targetDate: string;
      accent: GoalAccent;
    }) => {
      const id = makeSafeId('goal');
      const safeDate = VALIDATION_LIMITS.datePattern.test(input.targetDate)
        ? input.targetDate
        : new Date().toISOString().slice(0, 10);
      const payload = {
        ownerId: uid || 'local-user',
        name: clampString(input.name, VALIDATION_LIMITS.goalNameMax) || 'Savings Goal',
        targetAmount: clampAmount(input.targetAmount, false),
        currentAmount: clampAmount(input.currentAmount, true),
        targetDate: safeDate,
        accent: input.accent,
      };

      if (!uid) {
        setLocalGoals((prev) => [...prev, { id, ...payload }]);
        triggerHaptic('success');
        return;
      }

      const path = `users/${uid}/goals/${id}`;
      try {
        await setDoc(doc(db, 'users', uid, 'goals', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        triggerHaptic('success');
      } catch (error) {
        triggerHaptic('error');
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid]
  );

  const adjustGoalBalance = useCallback(
    async (id: string, delta: number) => {
      const goal = goals.find((g) => g.id === id);
      if (!goal) return;
      const nextAmount = clampAmount(Math.max(0, goal.currentAmount + delta), true);

      if (!uid) {
        setLocalGoals((prev) =>
          prev.map((g) => (g.id === id ? { ...g, currentAmount: nextAmount } : g))
        );
        triggerHaptic(delta >= 0 ? 'success' : 'medium');
        return;
      }

      const path = `users/${uid}/goals/${id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'goals', id), {
          currentAmount: nextAmount,
          updatedAt: serverTimestamp(),
        });
        triggerHaptic(delta >= 0 ? 'success' : 'medium');
      } catch (error) {
        triggerHaptic('error');
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, goals]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      if (!uid) {
        setLocalGoals((prev) => prev.filter((g) => g.id !== id));
        triggerHaptic('warning');
        return;
      }
      const path = `users/${uid}/goals/${id}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'goals', id));
        triggerHaptic('warning');
      } catch (error) {
        triggerHaptic('error');
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid]
  );

  // Guarded explicit demo seeding (<= 10 docs in batch, only triggered by user action)
  const loadDemoDataset = useCallback(async () => {
    if (!uid) {
      setLocalTransactions(buildDemoTransactions('local-user'));
      setLocalBudgets(buildDemoBudgets('local-user'));
      setLocalGoals(buildDemoGoals('local-user'));
      triggerHaptic('success');
      return;
    }

    const batch = writeBatch(db);
    const demoTx = buildDemoTransactions(uid).slice(0, 5);
    const demoBudgets = buildDemoBudgets(uid).slice(0, 3);
    const demoGoals = buildDemoGoals(uid).slice(0, 2);

    demoTx.forEach(({ id, ...rest }) => {
      batch.set(doc(db, 'users', uid, 'transactions', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    demoBudgets.forEach(({ id, ...rest }) => {
      batch.set(doc(db, 'users', uid, 'budgets', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    demoGoals.forEach(({ id, ...rest }) => {
      batch.set(doc(db, 'users', uid, 'goals', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    try {
      await batch.commit();
      triggerHaptic('success');
    } catch (error) {
      triggerHaptic('error');
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }, [uid]);

  return {
    authReady,
    user,
    authBusy,
    authError,
    syncing,
    isCloudMode: Boolean(uid),
    profile,
    transactions,
    budgets,
    goals,
    signInWithGoogle,
    signOutUser,
    updateProfile,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    upsertBudget,
    deleteBudget,
    addGoal,
    adjustGoalBalance,
    deleteGoal,
    loadDemoDataset,
  };
}
