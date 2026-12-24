import { useCallback, useEffect, useState } from 'react';
import {
  Handshake,
  Home,
  ListOrdered,
  Plus,
  Settings,
  Wallet as WalletIcon,
} from 'lucide-react';
import { CashAdjustSheet } from './components/CashAdjustSheet';
import { DebtsView } from './components/DebtsView';
import { HistorySubTab, HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { OfflineBanner } from './components/PWABanners';
import { QuickEntrySheet } from './components/QuickEntrySheet';
import { SettingsView } from './components/SettingsView';
import { WalletsView } from './components/WalletsView';
import { useAppData } from './hooks/useAppData';
import {
  DebtDirection,
  DeferredExpense,
  Shortcut,
  TabId,
  Transaction,
  TransactionType,
  Wallet,
} from './types';
import { formatMoney, todayISO } from './utils/format';

interface ToastState {
  message: string;
  undoTxId?: string;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'history', label: 'السجل', icon: ListOrdered },
  { id: 'wallets', label: 'المحافظ', icon: WalletIcon },
  { id: 'debts', label: 'ليا وعليا', icon: Handshake },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

export default function App() {
  const {
    data,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addWallet,
    updateWallet,
    adjustWalletBalance,
    deleteWallet,
    addDeferred,
    deleteDeferred,
    addDebt,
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
  } = useAppData();

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [historySubTab, setHistorySubTab] = useState<HistorySubTab>('log');
  const [debtInitialDir, setDebtInitialDir] = useState<DebtDirection>('receivable');

  // Sheets state
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickInitialType, setQuickInitialType] = useState<TransactionType>('expense');
  const [quickPrefill, setQuickPrefill] = useState<{
    type?: TransactionType;
    amount?: number;
    walletId?: string;
    categoryId?: string;
    note?: string;
  } | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [completingDeferred, setCompletingDeferred] = useState<DeferredExpense | null>(null);
  const [adjustingWallet, setAdjustingWallet] = useState<Wallet | null>(null);

  // Toast
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, undoTxId?: string) => {
    setToast({ message, undoTxId });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), toast.undoTxId ? 5000 : 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleOpenQuickEntry = useCallback(
    (opts?: {
      type?: TransactionType;
      prefill?: {
        type?: TransactionType;
        amount?: number;
        walletId?: string;
        categoryId?: string;
        note?: string;
      };
    }) => {
      setEditingTx(null);
      setCompletingDeferred(null);
      setQuickInitialType(opts?.type ?? 'expense');
      setQuickPrefill(opts?.prefill ?? null);
      setQuickOpen(true);
    },
    []
  );

  const handleQuickLogShortcut = useCallback(
    (sc: Shortcut) => {
      const targetWallet =
        data.wallets.find((w) => w.id === sc.walletId) ?? data.wallets[0];
      if (sc.amount && sc.amount > 0 && targetWallet) {
        const tx = addTransaction({
          type: sc.type,
          amount: sc.amount,
          walletId: targetWallet.id,
          categoryId: sc.categoryId,
          date: todayISO(),
          note: sc.note || sc.label,
        });
        showToast(
          `اتسجلت: ${sc.label} (${formatMoney(sc.amount, data.settings.currency)})`,
          tx.id
        );
      } else {
        handleOpenQuickEntry({
          type: sc.type,
          prefill: {
            type: sc.type,
            amount: sc.amount,
            walletId: targetWallet?.id,
            categoryId: sc.categoryId,
            note: sc.note || sc.label,
          },
        });
      }
    },
    [data.wallets, data.settings.currency, addTransaction, showToast, handleOpenQuickEntry]
  );

  const handleNavigate = useCallback((tab: TabId, subView?: string) => {
    setActiveTab(tab);
    if (tab === 'history') {
      if (subView === 'deferred' || subView === 'summary' || subView === 'log') {
        setHistorySubTab(subView);
      }
    }
    if (tab === 'debts' && (subView === 'receivable' || subView === 'payable')) {
      setDebtInitialDir(subView);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleSaveTx = useCallback(
    (
      tx: Omit<Transaction, 'id' | 'createdAt'>,
      opts: { fromDeferredId?: string; saveAsShortcut?: boolean }
    ) => {
      const saved = addTransaction(tx, opts.fromDeferredId);
      if (opts.saveAsShortcut && tx.type !== 'transfer') {
        addShortcut({
          label: tx.note || 'اختصار',
          type: tx.type,
          amount: tx.amount,
          categoryId: tx.categoryId,
          walletId: tx.walletId,
          note: tx.note,
        });
      }
      showToast(
        opts.fromDeferredId
          ? 'اتسجل المصروف المؤجل واتشال من القايمة.'
          : `اتسجلت العملية (${formatMoney(tx.amount, data.settings.currency)})`,
        saved.id
      );
    },
    [addTransaction, addShortcut, data.settings.currency, showToast]
  );

  const handleUpdateTx = useCallback(
    (id: string, tx: Omit<Transaction, 'id' | 'createdAt'>) => {
      updateTransaction(id, tx);
      showToast('اتحدثت العملية والرصيد اتظبط.');
    },
    [updateTransaction, showToast]
  );

  const handleDeleteTx = useCallback(
    (id: string) => {
      deleteTransaction(id);
      showToast('اتحذفت العملية والرصيد اتظبط.');
    },
    [deleteTransaction, showToast]
  );

  const handleSaveDeferred = useCallback(
    (item: Omit<DeferredExpense, 'id' | 'createdAt'>) => {
      addDeferred(item);
      showToast('اتحطت في «المؤجلة» عشان متنساهاش.');
    },
    [addDeferred, showToast]
  );

  const handleEditTx = useCallback((tx: Transaction) => {
    setCompletingDeferred(null);
    setQuickPrefill(null);
    setEditingTx(tx);
    setQuickOpen(true);
  }, []);

  const handleCompleteDeferred = useCallback((item: DeferredExpense) => {
    setEditingTx(null);
    setQuickPrefill(null);
    setCompletingDeferred(item);
    setQuickOpen(true);
  }, []);

  const deferredCount = data.deferred.length;

  return (
    <div className="min-h-screen bg-[#F4F6F5] text-[#111A17]">
      {/* Sticky Top Header (Clean 3-zone on desktop, compact 2-zone on mobile) */}
      <header className="sticky top-0 z-30 border-b border-[#E1E8E4] bg-white/95 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 md:gap-8 md:px-6">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-display text-xl font-extrabold tracking-tight text-[#0D6E52] whitespace-nowrap shrink-0"
          >
            فلوسي
          </button>

          {/* Zone 2: Desktop Navigation */}
          <nav className="hidden items-center gap-6 md:flex" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative py-1 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[#0D6E52]'
                      : 'text-[#52635D] hover:text-[#111A17]'
                  }`}
                >
                  {item.label}
                  {item.id === 'history' && deferredCount > 0
                    ? ` (${deferredCount})`
                    : ''}
                  {active && (
                    <span className="absolute right-0 left-0 -bottom-[17px] h-0.5 rounded-full bg-[#0D6E52]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={() => handleOpenQuickEntry({ type: 'expense' })}
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#0D6E52] px-3.5 text-sm font-bold text-white hover:bg-[#0A5842] active:scale-[0.98] transition whitespace-nowrap"
          >
            <Plus size={17} strokeWidth={2.5} />
            <span>سجّل عملية</span>
          </button>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-4 md:px-6 md:pb-10 md:pt-6">
        <OfflineBanner />

        {activeTab === 'home' && (
          <HomeView
            wallets={data.wallets}
            transactions={data.transactions}
            categories={data.categories}
            deferred={data.deferred}
            debts={data.debts}
            shortcuts={data.shortcuts}
            currency={data.settings.currency}
            monthlyBudget={data.settings.monthlyBudget}
            reminderDays={data.settings.reminderDays}
            onOpenQuickEntry={handleOpenQuickEntry}
            onQuickLogShortcut={handleQuickLogShortcut}
            onAdjustWallet={(w) => setAdjustingWallet(w)}
            onEditTx={handleEditTx}
            onNavigate={handleNavigate}
            onCompleteDeferred={handleCompleteDeferred}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            subTab={historySubTab}
            onSubTabChange={setHistorySubTab}
            transactions={data.transactions}
            deferred={data.deferred}
            wallets={data.wallets}
            categories={data.categories}
            currency={data.settings.currency}
            monthlyBudget={data.settings.monthlyBudget}
            onEditTx={handleEditTx}
            onAddDeferred={handleSaveDeferred}
            onDeleteDeferred={(id) => {
              deleteDeferred(id);
              showToast('اتشالت من المؤجلة.');
            }}
            onCompleteDeferred={handleCompleteDeferred}
            onOpenBudgetSettings={() => handleNavigate('settings')}
          />
        )}

        {activeTab === 'wallets' && (
          <WalletsView
            wallets={data.wallets}
            currency={data.settings.currency}
            onAddWallet={(w) => {
              addWallet(w);
              showToast(`اتضافت محفظة «${w.name}».`);
            }}
            onUpdateWallet={(id, patch) => {
              updateWallet(id, patch);
              showToast('اتحدثت المحفظة.');
            }}
            onDeleteWallet={(id) => {
              deleteWallet(id);
              showToast('اتحذفت المحفظة.');
            }}
            onAdjustWallet={(w) => setAdjustingWallet(w)}
            onStartTransfer={(fromId) =>
              handleOpenQuickEntry({
                type: 'transfer',
                prefill: { walletId: fromId },
              })
            }
          />
        )}

        {activeTab === 'debts' && (
          <DebtsView
            debts={data.debts}
            wallets={data.wallets}
            currency={data.settings.currency}
            initialDirection={debtInitialDir}
            onAddDebt={(input) => {
              addDebt(input);
              showToast('اتحفظ البند في ليا وعليا.');
            }}
            onDeleteDebt={(id) => {
              deleteDebt(id);
              showToast('اتحذف البند.');
            }}
            onSettleDebt={(debtId, amount, opts) => {
              settleDebt(debtId, amount, opts);
              showToast(`اتسجلت التسوية (${formatMoney(amount, data.settings.currency)}).`);
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            data={data}
            wallets={data.wallets}
            categories={data.categories}
            shortcuts={data.shortcuts}
            settings={data.settings}
            onUpdateSettings={updateSettings}
            onAddCategory={addCategory}
            onUpdateCategory={updateCategory}
            onDeleteCategory={deleteCategory}
            onAddShortcut={addShortcut}
            onDeleteShortcut={deleteShortcut}
            onRestoreBackup={restoreBackup}
            onResetAll={resetAllData}
            onToast={(m) => showToast(m)}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="تنقل الموبايل"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#DDE5E0] bg-white/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
                  active ? 'text-[#0D6E52]' : 'text-[#5C6E67]'
                }`}
              >
                <Icon size={21} strokeWidth={active ? 2.4 : 1.9} />
                <span className="truncate">{item.label}</span>
                {item.id === 'history' && deferredCount > 0 && (
                  <span className="tabular-nums absolute top-1.5 right-[24%] min-w-[17px] rounded-full bg-[#B4690E] px-1 text-center text-[10px] font-bold leading-[17px] text-white">
                    {deferredCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Entry / Edit / Deferred Sheet */}
      <QuickEntrySheet
        open={quickOpen}
        onClose={() => {
          setQuickOpen(false);
          setEditingTx(null);
          setCompletingDeferred(null);
          setQuickPrefill(null);
        }}
        wallets={data.wallets}
        categories={data.categories}
        currency={data.settings.currency}
        initialType={quickInitialType}
        editingTx={editingTx}
        completingDeferred={completingDeferred}
        prefill={quickPrefill}
        onSaveTx={handleSaveTx}
        onUpdateTx={handleUpdateTx}
        onDeleteTx={handleDeleteTx}
        onSaveDeferred={handleSaveDeferred}
      />

      {/* Pocket Cash / Wallet Quick Balance Adjust Sheet */}
      <CashAdjustSheet
        wallet={adjustingWallet}
        currency={data.settings.currency}
        onClose={() => setAdjustingWallet(null)}
        onConfirm={(walletId, newBalance, recordAsTx, noteText) => {
          adjustWalletBalance(walletId, newBalance, recordAsTx, noteText);
          showToast('اتحدث الرصيد.');
        }}
      />

      {/* Toast Notification with optional Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-[#111A17] px-4 py-3 text-sm font-medium text-white shadow-lg md:bottom-6"
        >
          <span className="truncate">{toast.message}</span>
          {toast.undoTxId && (
            <button
              type="button"
              onClick={() => {
                deleteTransaction(toast.undoTxId!);
                setToast({ message: 'تم التراجع عن العملية.' });
              }}
              className="shrink-0 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25"
            >
              تراجع
            </button>
          )}
        </div>
      )}
    </div>
  );
}
