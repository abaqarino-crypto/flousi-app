import { useEffect, useState } from 'react';
import { Clock, Trash2, X, ArrowLeftRight, BookmarkPlus } from 'lucide-react';
import {
  Category,
  DeferredExpense,
  Transaction,
  TransactionType,
  Wallet,
} from '../types';
import { formatMoney, parseSafeAmount, todayISO } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface QuickEntrySheetProps {
  open: boolean;
  onClose: () => void;
  wallets: Wallet[];
  categories: Category[];
  currency: string;
  initialType?: TransactionType;
  initialTabDeferOnly?: boolean;
  editingTx?: Transaction | null;
  completingDeferred?: DeferredExpense | null;
  prefill?: {
    type?: TransactionType;
    amount?: number;
    walletId?: string;
    categoryId?: string;
    note?: string;
  } | null;
  onSaveTx: (
    tx: Omit<Transaction, 'id' | 'createdAt'>,
    opts: { fromDeferredId?: string; saveAsShortcut?: boolean }
  ) => void;
  onUpdateTx: (id: string, tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onDeleteTx: (id: string) => void;
  onSaveDeferred: (item: Omit<DeferredExpense, 'id' | 'createdAt'>) => void;
}

const QUICK_AMOUNTS = [20, 50, 100, 200, 500];

export function QuickEntrySheet({
  open,
  onClose,
  wallets,
  categories,
  currency,
  initialType = 'expense',
  editingTx,
  completingDeferred,
  prefill,
  onSaveTx,
  onUpdateTx,
  onDeleteTx,
  onSaveDeferred,
}: QuickEntrySheetProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amountStr, setAmountStr] = useState('');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [toWalletId, setToWalletId] = useState(wallets[1]?.id ?? wallets[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [saveShortcut, setSaveShortcut] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const visibleCategories = categories.filter(
    (c) => (type === 'income' ? c.kind === 'income' : c.kind === 'expense')
  );

  useEffect(() => {
    if (!open) return;
    setError('');
    setConfirmDelete(false);
    setSaveShortcut(false);

    if (editingTx) {
      setType(editingTx.type);
      setAmountStr(String(editingTx.amount));
      setWalletId(editingTx.walletId);
      setToWalletId(editingTx.toWalletId || wallets.find((w) => w.id !== editingTx.walletId)?.id || wallets[0]?.id || '');
      setCategoryId(editingTx.categoryId || '');
      setDate(editingTx.date);
      setNote(editingTx.note);
      return;
    }

    if (completingDeferred) {
      setType('expense');
      setAmountStr(completingDeferred.amount ? String(completingDeferred.amount) : '');
      setWalletId(completingDeferred.walletId || wallets[0]?.id || '');
      setToWalletId(wallets[1]?.id || wallets[0]?.id || '');
      setCategoryId(completingDeferred.categoryId || categories.find((c) => c.kind === 'expense')?.id || '');
      setDate(todayISO());
      setNote(completingDeferred.note || '');
      return;
    }

    const nextType = prefill?.type ?? initialType;
    setType(nextType);
    setAmountStr(prefill?.amount ? String(prefill.amount) : '');
    const defaultWallet = prefill?.walletId || wallets[0]?.id || '';
    setWalletId(defaultWallet);
    setToWalletId(wallets.find((w) => w.id !== defaultWallet)?.id || defaultWallet);
    const defaultCat =
      prefill?.categoryId ||
      categories.find((c) => c.kind === (nextType === 'income' ? 'income' : 'expense'))?.id ||
      '';
    setCategoryId(defaultCat);
    setDate(todayISO());
    setNote(prefill?.note || '');
  }, [open, editingTx, completingDeferred, prefill, initialType, wallets, categories]);

  // Keep category compatible when switching expense <-> income
  useEffect(() => {
    if (type === 'transfer') return;
    const match = categories.find((c) => c.id === categoryId && c.kind === type);
    if (!match) {
      const first = categories.find((c) => c.kind === type);
      setCategoryId(first?.id ?? '');
    }
  }, [type, categoryId, categories]);

  if (!open) return null;

  const amountVal = parseSafeAmount(amountStr);

  const handleAddQuick = (add: number) => {
    const next = Math.round((amountVal + add) * 100) / 100;
    setAmountStr(String(next));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amountVal <= 0) {
      setError('اكتب المبلغ الأول.');
      return;
    }
    if (!walletId) {
      setError('اختار المحفظة.');
      return;
    }
    if (type === 'transfer') {
      if (!toWalletId || toWalletId === walletId) {
        setError('اختار محفظة تانية تحوّل ليها.');
        return;
      }
    }

    const catName = visibleCategories.find((c) => c.id === categoryId)?.name;
    const fromName = wallets.find((w) => w.id === walletId)?.name;
    const toName = wallets.find((w) => w.id === toWalletId)?.name;

    const finalNote =
      note.trim() ||
      (type === 'transfer' ? `تحويل من ${fromName ?? ''} إلى ${toName ?? ''}` : catName || '');

    const payload: Omit<Transaction, 'id' | 'createdAt'> = {
      type,
      amount: amountVal,
      walletId,
      toWalletId: type === 'transfer' ? toWalletId : undefined,
      categoryId: type === 'transfer' ? undefined : categoryId || undefined,
      date: date || todayISO(),
      note: finalNote,
    };

    if (editingTx) {
      onUpdateTx(editingTx.id, payload);
    } else {
      onSaveTx(payload, {
        fromDeferredId: completingDeferred?.id,
        saveAsShortcut: type !== 'transfer' && saveShortcut,
      });
    }
    onClose();
  };

  const handleDefer = () => {
    const cleanNote = note.trim() || visibleCategories.find((c) => c.id === categoryId)?.name || '';
    if (!cleanNote && amountVal <= 0) {
      setError('اكتب كلمة أو مبلغ عشان متنساش دي بتاعة إيه.');
      return;
    }
    onSaveDeferred({
      amount: amountVal > 0 ? amountVal : undefined,
      walletId: walletId || undefined,
      categoryId: type === 'expense' ? categoryId || undefined : undefined,
      note: cleanNote || 'مصروف مؤجل',
    });
    onClose();
  };

  const handleDelete = () => {
    if (!editingTx) return;
    onDeleteTx(editingTx.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0D1A15]/50 backdrop-blur-[2px] md:items-center md:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-sheet-up flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl md:max-w-lg md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle on mobile */}
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[#D5DDD9] md:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6ECE9] px-5 py-3.5">
          <h2 className="font-display text-lg font-bold text-[#111A17]">
            {editingTx
              ? 'تعديل العملية'
              : completingDeferred
                ? 'استكمال مصروف مؤجل'
                : 'تسجيل سريع'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#52635D] hover:bg-[#F1F5F3]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Type segmented control */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#EEF2F0] p-1">
            {(
              [
                { id: 'expense', label: 'مصروف' },
                { id: 'income', label: 'دخل' },
                { id: 'transfer', label: 'تحويل' },
              ] as const
            ).map((opt) => {
              const active = type === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setType(opt.id);
                    setError('');
                  }}
                  className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors ${
                    active
                      ? opt.id === 'expense'
                        ? 'bg-[#C2383A] text-white shadow-sm'
                        : opt.id === 'income'
                          ? 'bg-[#0D6E52] text-white shadow-sm'
                          : 'bg-[#1E5B7A] text-white shadow-sm'
                      : 'text-[#44544E] hover:bg-white/70'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Big Amount Input */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#52635D]">
              المبلغ ({currency})
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                inputMode="decimal"
                autoFocus={!editingTx}
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  setError('');
                }}
                placeholder="0"
                className="tabular-nums font-display w-full rounded-2xl border border-[#CFD8D4] bg-[#F8FAF9] px-4 py-3.5 text-center text-3xl font-extrabold text-[#111A17] placeholder:text-[#A5B4AE] focus:border-[#0D6E52] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D6E52]/20"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleAddQuick(val)}
                  className="tabular-nums min-h-[38px] flex-1 rounded-xl border border-[#DDE4E0] bg-white px-2 text-xs font-semibold text-[#33443E] hover:bg-[#F1F5F3] active:scale-[0.98]"
                >
                  +{val}
                </button>
              ))}
              {amountVal > 0 && (
                <button
                  type="button"
                  onClick={() => setAmountStr('')}
                  className="min-h-[38px] rounded-xl px-2.5 text-xs font-medium text-[#C2383A] hover:bg-[#FDF2F2]"
                >
                  مسح
                </button>
              )}
            </div>
          </div>

          {/* Wallet picker */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#52635D]">
              {type === 'transfer' ? 'من محفظة' : type === 'income' ? 'على محفظة' : 'دفعت من'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {wallets.map((w) => {
                const selected = w.id === walletId;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      setWalletId(w.id);
                      if (type === 'transfer' && w.id === toWalletId) {
                        const other = wallets.find((o) => o.id !== w.id);
                        if (other) setToWalletId(other.id);
                      }
                    }}
                    className={`flex min-h-[52px] flex-col items-start justify-center rounded-2xl border px-3 py-2 text-right transition-colors ${
                      selected
                        ? 'border-[#0D6E52] bg-[#0D6E52]/8 text-[#0D6E52]'
                        : 'border-[#E0E7E3] bg-white text-[#22302B] hover:bg-[#F6F8F7]'
                    }`}
                  >
                    <span className="w-full truncate text-sm font-bold">{w.name}</span>
                    <span className="tabular-nums text-[11px] text-[#5D6E68]">
                      {formatMoney(w.balance, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Destination wallet for Transfer */}
          {type === 'transfer' && (
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#52635D]">
                <ArrowLeftRight size={14} />
                <span>إلى محفظة</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {wallets.map((w) => {
                  const disabled = w.id === walletId;
                  const selected = w.id === toWalletId && !disabled;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setToWalletId(w.id)}
                      className={`flex min-h-[52px] flex-col items-start justify-center rounded-2xl border px-3 py-2 text-right transition-colors ${
                        disabled
                          ? 'cursor-not-allowed border-[#ECEFED] bg-[#F6F8F7] text-[#A2B0AB]'
                          : selected
                            ? 'border-[#1E5B7A] bg-[#1E5B7A]/10 text-[#1E5B7A]'
                            : 'border-[#E0E7E3] bg-white text-[#22302B] hover:bg-[#F6F8F7]'
                      }`}
                    >
                      <span className="w-full truncate text-sm font-bold">{w.name}</span>
                      <span className="tabular-nums text-[11px] text-[#5D6E68]">
                        {formatMoney(w.balance, currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Category picker */}
          {type !== 'transfer' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#52635D]">التصنيف</label>
              <div className="grid grid-cols-4 gap-1.5">
                {visibleCategories.map((c) => {
                  const selected = c.id === categoryId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategoryId(c.id)}
                      className={`flex min-h-[62px] flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2 text-center transition-colors ${
                        selected
                          ? 'border-[#0D6E52] bg-[#0D6E52]/10 text-[#0D6E52]'
                          : 'border-[#E5EBE8] bg-white text-[#3D4E48] hover:bg-[#F6F8F7]'
                      }`}
                    >
                      <CategoryIcon name={c.icon} size={18} />
                      <span className="w-full truncate text-[11px] font-semibold">{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Note & Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#52635D]">
                ملحوظة (اختياري)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setError('');
                }}
                placeholder={type === 'transfer' ? 'سبب التحويل مثلًا' : 'مثلاً: سوبرماركت، بنزين، قهوة'}
                className="min-h-[48px] w-full rounded-xl border border-[#D4DDD9] bg-white px-3.5 text-sm text-[#111A17] placeholder:text-[#96A6A0] focus:border-[#0D6E52] focus:outline-none focus:ring-2 focus:ring-[#0D6E52]/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#52635D]">التاريخ</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="tabular-nums min-h-[48px] w-full rounded-xl border border-[#D4DDD9] bg-white px-3 text-sm text-[#111A17] focus:border-[#0D6E52] focus:outline-none focus:ring-2 focus:ring-[#0D6E52]/15"
              />
            </div>
          </div>

          {/* Save as Shortcut option (for new non-transfer tx) */}
          {!editingTx && type !== 'transfer' && (
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl bg-[#F5F8F6] px-3 py-2 text-xs font-medium text-[#33443E]">
              <input
                type="checkbox"
                checked={saveShortcut}
                onChange={(e) => setSaveShortcut(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0D6E52]"
              />
              <BookmarkPlus size={16} className="text-[#0D6E52]" />
              <span>احفظها كاختصار سريع في الرئيسية عشان أسجلها بضغطة واحدة</span>
            </label>
          )}

          {error && (
            <p className="rounded-xl bg-[#FDF2F2] px-3 py-2.5 text-sm font-medium text-[#B83232]">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="sticky bottom-0 -mx-5 border-t border-[#E6ECE9] bg-white px-5 pb-safe pt-3 space-y-2">
            <button
              type="submit"
              className="min-h-[52px] w-full rounded-2xl bg-[#0D6E52] px-4 text-base font-bold text-white shadow-sm hover:bg-[#0A5842] active:scale-[0.99] transition"
            >
              {editingTx ? 'حفظ التعديل' : 'حفظ العملية'}
            </button>

            {!editingTx && !completingDeferred && (
              <button
                type="button"
                onClick={handleDefer}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#D8C69B] bg-[#FDF8EC] px-4 text-sm font-bold text-[#8A5A0A] hover:bg-[#FAF0D7] active:scale-[0.99] transition"
              >
                <Clock size={18} />
                <span>أجّلها / لسه هسجّلها بعدين</span>
              </button>
            )}

            {editingTx && (
              <div className="pt-1">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl text-sm font-semibold text-[#B83232] hover:bg-[#FDF2F2]"
                  >
                    <Trash2 size={16} />
                    <span>حذف العملية دي</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl bg-[#FDF2F2] p-2">
                    <span className="flex-1 text-xs font-semibold text-[#8E2323]">
                      متأكد إنك عايز تحذفها؟ الرصيد هيتظبط لوحده.
                    </span>
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="min-h-[40px] rounded-lg bg-[#B83232] px-3 text-xs font-bold text-white"
                    >
                      احذف
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[40px] rounded-lg px-2.5 text-xs font-semibold text-[#44544E]"
                    >
                      لأ
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
