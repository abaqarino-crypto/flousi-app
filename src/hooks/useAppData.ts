import { useCallback, useEffect, useState } from 'react';
import { createInitialData, DEFAULT_CATEGORIES, DEFAULT_WALLETS } from '../data/defaults';
import {
  AppData,
  AppSettings,
  Category,
  DebtDirection,
  DebtItem,
  DeferredExpense,
  Shortcut,
  Transaction,
  Wallet,
} from '../types';
import { generateId, todayISO } from '../utils/format';

const STORAGE_KEY = 'feloosy_personal_finance_v1';

function applyTxDelta(wallets: Wallet[], tx: Transaction, multiplier: 1 | -1): Wallet[] {
  return wallets.map((w) => {
    let delta = 0;
    if (tx.type === 'expense') {
      if (w.id === tx.walletId) delta -= tx.amount * multiplier;
    } else if (tx.type === 'income') {
      if (w.id === tx.walletId) delta += tx.amount * multiplier;
    } else if (tx.type === 'transfer') {
      if (w.id === tx.walletId) delta -= tx.amount * multiplier;
      if (tx.toWalletId && w.id === tx.toWalletId) delta += tx.amount * multiplier;
    }
    if (delta === 0) return w;
    return { ...w, balance: Math.round((w.balance + delta) * 100) / 100 };
  });
}

function loadStoredData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || typeof parsed !== 'object') return createInitialData();
    return {
      version: 1,
      wallets: Array.isArray(parsed.wallets) && parsed.wallets.length > 0 ? parsed.wallets : DEFAULT_WALLETS,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      categories: Array.isArray(parsed.categories) && parsed.categories.length > 0 ? parsed.categories : DEFAULT_CATEGORIES,
      deferred: Array.isArray(parsed.deferred) ? parsed.deferred : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      shortcuts: Array.isArray(parsed.shortcuts) ? parsed.shortcuts : [],
      settings: {
        currency: parsed.settings?.currency || 'ج.م',
        monthlyBudget: Number(parsed.settings?.monthlyBudget) || 0,
        reminderDays: Number.isFinite(parsed.settings?.reminderDays) ? Number(parsed.settings?.reminderDays) : 3,
      },
    };
  } catch {
    return createInitialData();
  }
}

export function validateBackupPayload(raw: string): { valid: true; data: AppData } | { valid: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'الملف ده مش نسخة احتياطية صح.' };
    }
    if (!Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) {
      return { valid: false, error: 'البيانات في الملف ناقصة (لازم يكون فيه محافظ وسجل عمليات).' };
    }
    const cleanData: AppData = {
      version: 1,
      wallets: parsed.wallets.filter((w) => w && w.id && w.name),
      transactions: parsed.transactions.filter((t) => t && t.id && typeof t.amount === 'number'),
      categories: Array.isArray(parsed.categories) && parsed.categories.length > 0 ? parsed.categories : DEFAULT_CATEGORIES,
      deferred: Array.isArray(parsed.deferred) ? parsed.deferred : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      shortcuts: Array.isArray(parsed.shortcuts) ? parsed.shortcuts : [],
      settings: {
        currency: parsed.settings?.currency || 'ج.م',
        monthlyBudget: Number(parsed.settings?.monthlyBudget) || 0,
        reminderDays: Number.isFinite(parsed.settings?.reminderDays) ? Number(parsed.settings?.reminderDays) : 3,
      },
    };
    if (cleanData.wallets.length === 0) {
      return { valid: false, error: 'مفيش محافظ في النسخة الاحتياطية دي.' };
    }
    return { valid: true, data: cleanData };
  } catch {
    return { valid: false, error: 'مقدرتش أقرأ الملف. اتأكد إنه ملف JSON بتاع فلوسي.' };
  }
}

export function useAppData() {
  const [data, setData] = useState<AppData>(() => loadStoredData());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage full or disabled; ignore gracefully
    }
  }, [data]);

  // Transactions
  const addTransaction = useCallback(
    (input: Omit<Transaction, 'id' | 'createdAt'>, fromDeferredId?: string) => {
      const tx: Transaction = {
        ...input,
        id: generateId('tx'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        wallets: applyTxDelta(prev.wallets, tx, 1),
        transactions: [tx, ...prev.transactions],
        deferred: fromDeferredId ? prev.deferred.filter((d) => d.id !== fromDeferredId) : prev.deferred,
      }));
      return tx;
    },
    []
  );

  const updateTransaction = useCallback((id: string, input: Omit<Transaction, 'id' | 'createdAt'>) => {
    setData((prev) => {
      const oldTx = prev.transactions.find((t) => t.id === id);
      if (!oldTx) return prev;
      const updatedTx: Transaction = { ...oldTx, ...input };
      const revertedWallets = applyTxDelta(prev.wallets, oldTx, -1);
      const nextWallets = applyTxDelta(revertedWallets, updatedTx, 1);
      return {
        ...prev,
        wallets: nextWallets,
        transactions: prev.transactions.map((t) => (t.id === id ? updatedTx : t)),
      };
    });
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setData((prev) => {
      const oldTx = prev.transactions.find((t) => t.id === id);
      if (!oldTx) return prev;
      return {
        ...prev,
        wallets: applyTxDelta(prev.wallets, oldTx, -1),
        transactions: prev.transactions.filter((t) => t.id !== id),
      };
    });
  }, []);

  // Wallets
  const addWallet = useCallback((input: Omit<Wallet, 'id' | 'createdAt'>) => {
    const wallet: Wallet = {
      ...input,
      id: generateId('w'),
      balance: Math.round(input.balance * 100) / 100,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, wallets: [...prev.wallets, wallet] }));
    return wallet;
  }, []);

  const updateWallet = useCallback((id: string, patch: Partial<Omit<Wallet, 'id' | 'createdAt'>>) => {
    setData((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => {
        if (w.id !== id) return w;
        const nextBalance =
          patch.balance !== undefined ? Math.round(patch.balance * 100) / 100 : w.balance;
        return { ...w, ...patch, balance: nextBalance };
      }),
    }));
  }, []);

  const adjustWalletBalance = useCallback(
    (walletId: string, newBalance: number, recordAsTx: boolean, noteText?: string) => {
      setData((prev) => {
        const w = prev.wallets.find((item) => item.id === walletId);
        if (!w) return prev;
        const target = Math.round(newBalance * 100) / 100;
        const diff = Math.round((target - w.balance) * 100) / 100;
        if (Math.abs(diff) < 0.005) return prev;

        const nextWallets = prev.wallets.map((item) =>
          item.id === walletId ? { ...item, balance: target } : item
        );

        if (!recordAsTx) {
          return { ...prev, wallets: nextWallets };
        }

        const tx: Transaction = {
          id: generateId('tx'),
          type: diff > 0 ? 'income' : 'expense',
          amount: Math.abs(diff),
          walletId,
          categoryId: diff > 0 ? 'c_other_inc' : 'c_other_exp',
          date: todayISO(),
          note: noteText?.trim() || `تعديل رصيد ${w.name}`,
          createdAt: new Date().toISOString(),
        };

        return {
          ...prev,
          wallets: nextWallets,
          transactions: [tx, ...prev.transactions],
        };
      });
    },
    []
  );

  const deleteWallet = useCallback((id: string) => {
    setData((prev) => {
      if (prev.wallets.length <= 1) return prev;
      return {
        ...prev,
        wallets: prev.wallets.filter((w) => w.id !== id),
      };
    });
  }, []);

  // Deferred expenses
  const addDeferred = useCallback((input: Omit<DeferredExpense, 'id' | 'createdAt'>) => {
    const item: DeferredExpense = {
      ...input,
      id: generateId('def'),
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, deferred: [item, ...prev.deferred] }));
    return item;
  }, []);

  const updateDeferred = useCallback((id: string, patch: Partial<Omit<DeferredExpense, 'id' | 'createdAt'>>) => {
    setData((prev) => ({
      ...prev,
      deferred: prev.deferred.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  }, []);

  const deleteDeferred = useCallback((id: string) => {
    setData((prev) => ({ ...prev, deferred: prev.deferred.filter((d) => d.id !== id) }));
  }, []);

  // Debts
  const addDebt = useCallback(
    (input: { direction: DebtDirection; person: string; amount: number; dueDate?: string; note?: string }) => {
      const debt: DebtItem = {
        id: generateId('debt'),
        direction: input.direction,
        person: input.person.trim(),
        amount: Math.round(input.amount * 100) / 100,
        dueDate: input.dueDate || undefined,
        note: input.note?.trim() || undefined,
        settlements: [],
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, debts: [debt, ...prev.debts] }));
      return debt;
    },
    []
  );

  const updateDebt = useCallback((id: string, patch: Partial<Omit<DebtItem, 'id' | 'createdAt' | 'settlements'>>) => {
    setData((prev) => ({
      ...prev,
      debts: prev.debts.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  }, []);

  const deleteDebt = useCallback((id: string) => {
    setData((prev) => ({ ...prev, debts: prev.debts.filter((d) => d.id !== id) }));
  }, []);

  const settleDebt = useCallback(
    (debtId: string, amount: number, opts: { date?: string; note?: string; walletId?: string; updateWallet: boolean }) => {
      setData((prev) => {
        const debt = prev.debts.find((d) => d.id === debtId);
        if (!debt) return prev;
        const cleanAmt = Math.round(amount * 100) / 100;
        if (cleanAmt <= 0) return prev;

        const settlementId = generateId('set');
        const date = opts.date || todayISO();
        let nextWallets = prev.wallets;
        let nextTxs = prev.transactions;
        let txId: string | undefined;

        if (opts.updateWallet && opts.walletId) {
          txId = generateId('tx');
          const tx: Transaction = {
            id: txId,
            type: debt.direction === 'receivable' ? 'income' : 'expense',
            amount: cleanAmt,
            walletId: opts.walletId,
            categoryId: debt.direction === 'receivable' ? 'c_other_inc' : 'c_other_exp',
            date,
            note:
              opts.note?.trim() ||
              (debt.direction === 'receivable' ? `تحصيل من ${debt.person}` : `سداد لـ ${debt.person}`),
            createdAt: new Date().toISOString(),
          };
          nextWallets = applyTxDelta(prev.wallets, tx, 1);
          nextTxs = [tx, ...prev.transactions];
        }

        const nextDebts = prev.debts.map((d) =>
          d.id === debtId
            ? {
                ...d,
                settlements: [
                  ...d.settlements,
                  {
                    id: settlementId,
                    amount: cleanAmt,
                    date,
                    note: opts.note?.trim() || undefined,
                    walletId: opts.updateWallet ? opts.walletId : undefined,
                    transactionId: txId,
                  },
                ],
              }
            : d
        );

        return {
          ...prev,
          wallets: nextWallets,
          transactions: nextTxs,
          debts: nextDebts,
        };
      });
    },
    []
  );

  // Categories
  const addCategory = useCallback((input: Omit<Category, 'id'>) => {
    const cat: Category = { ...input, id: generateId('cat') };
    setData((prev) => ({ ...prev, categories: [...prev.categories, cat] }));
    return cat;
  }, []);

  const updateCategory = useCallback((id: string, patch: Partial<Omit<Category, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteCategory = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
  }, []);

  // Shortcuts
  const addShortcut = useCallback((input: Omit<Shortcut, 'id'>) => {
    const sc: Shortcut = { ...input, id: generateId('sc') };
    setData((prev) => ({ ...prev, shortcuts: [...prev.shortcuts, sc] }));
    return sc;
  }, []);

  const deleteShortcut = useCallback((id: string) => {
    setData((prev) => ({ ...prev, shortcuts: prev.shortcuts.filter((s) => s.id !== id) }));
  }, []);

  // Settings
  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  // Backup / Restore / Reset
  const restoreBackup = useCallback((nextData: AppData) => {
    setData(nextData);
  }, []);

  const resetAllData = useCallback(() => {
    setData(createInitialData());
  }, []);

  return {
    data,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addWallet,
    updateWallet,
    adjustWalletBalance,
    deleteWallet,
    addDeferred,
    updateDeferred,
    deleteDeferred,
    addDebt,
    updateDebt,
    deleteDebt,
    settleDebt,
    addCategory,
    updateCategory,
    deleteCategory,
    addShortcut,
    deleteShortcut,
    updateSettings,
    restoreBackup,
    resetAllData,
  };
}
