import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { Wallet } from '../types';
import { formatMoney, parseSignedAmount } from '../utils/format';

interface CashAdjustSheetProps {
  wallet: Wallet | null;
  currency: string;
  onClose: () => void;
  onConfirm: (walletId: string, newBalance: number, recordAsTx: boolean, note?: string) => void;
}

export function CashAdjustSheet({ wallet, currency, onClose, onConfirm }: CashAdjustSheetProps) {
  const [balanceStr, setBalanceStr] = useState('');
  const [recordAsTx, setRecordAsTx] = useState(true);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!wallet) return;
    setBalanceStr(String(wallet.balance));
    setRecordAsTx(true);
    setNote('');
  }, [wallet]);

  if (!wallet) return null;

  const targetBalance = parseSignedAmount(balanceStr);
  const diff = Math.round((targetBalance - wallet.balance) * 100) / 100;

  const step = (delta: number) => {
    const next = Math.round((targetBalance + delta) * 100) / 100;
    setBalanceStr(String(next));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(wallet.id, targetBalance, recordAsTx, note);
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
        className="animate-sheet-up w-full rounded-t-3xl bg-white shadow-xl md:max-w-md md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[#D5DDD9] md:hidden" />

        <div className="flex items-center justify-between border-b border-[#E6ECE9] px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111A17]">
              تعديل رصيد {wallet.name}
            </h2>
            <p className="tabular-nums text-xs text-[#52635D]">
              المسجل دلوقتي: {formatMoney(wallet.balance, currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#52635D] hover:bg-[#F1F5F3]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 px-5 py-5 pb-safe">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#52635D]">
              معاك كام فعليًا دلوقتي؟
            </label>
            <input
              type="text"
              inputMode="decimal"
              autoFocus
              value={balanceStr}
              onChange={(e) => setBalanceStr(e.target.value)}
              className="tabular-nums font-display w-full rounded-2xl border border-[#CFD8D4] bg-[#F8FAF9] px-4 py-3.5 text-center text-3xl font-extrabold text-[#111A17] focus:border-[#0D6E52] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D6E52]/20"
            />

            <div className="mt-2.5 grid grid-cols-6 gap-1.5">
              {[-100, -50, -20, 20, 50, 100].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => step(d)}
                  className={`tabular-nums flex min-h-[42px] items-center justify-center rounded-xl border text-xs font-bold active:scale-[0.97] ${
                    d < 0
                      ? 'border-[#EED1D1] bg-[#FDF6F6] text-[#B83232]'
                      : 'border-[#C9E3DA] bg-[#F2F9F6] text-[#0D6E52]'
                  }`}
                >
                  {d < 0 ? <Minus size={11} className="ml-0.5" /> : <Plus size={11} className="ml-0.5" />}
                  {Math.abs(d)}
                </button>
              ))}
            </div>
          </div>

          {Math.abs(diff) >= 0.01 && (
            <div
              className={`rounded-2xl px-4 py-3 text-sm font-bold flex items-center justify-between ${
                diff > 0
                  ? 'bg-[#EEF8F4] text-[#0D6E52]'
                  : 'bg-[#FDF2F2] text-[#B83232]'
              }`}
            >
              <span>{diff > 0 ? 'الفرق (زيادة)' : 'الفرق (نقص)'}</span>
              <span className="tabular-nums">{formatMoney(diff, currency, true)}</span>
            </div>
          )}

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl bg-[#F5F8F6] px-3 py-2 text-xs font-medium text-[#33443E]">
            <input
              type="checkbox"
              checked={recordAsTx}
              onChange={(e) => setRecordAsTx(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0D6E52]"
            />
            <span>سجّل الفرق كعملية في السجل (شيل العلامة لو بتظبط الرصيد المبدئي بس)</span>
          </label>

          {recordAsTx && Math.abs(diff) >= 0.01 && (
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ملحوظة اختيارية (مثلاً: فرق كاش جيبك)"
              className="min-h-[46px] w-full rounded-xl border border-[#D4DDD9] px-3.5 text-sm text-[#111A17] placeholder:text-[#96A6A0] focus:border-[#0D6E52] focus:outline-none"
            />
          )}

          <button
            type="submit"
            className="min-h-[52px] w-full rounded-2xl bg-[#0D6E52] text-base font-bold text-white hover:bg-[#0A5842] active:scale-[0.99]"
          >
            تحديث الرصيد
          </button>
        </form>
      </div>
    </div>
  );
}
