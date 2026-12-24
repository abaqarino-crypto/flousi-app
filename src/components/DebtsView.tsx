import { useState } from 'react';
import { Calendar, CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { DebtDirection, DebtItem, Wallet } from '../types';
import {
  formatDueCountdown,
  formatMoney,
  formatShortDate,
  parseSafeAmount,
  todayISO,
} from '../utils/format';

interface DebtsViewProps {
  debts: DebtItem[];
  wallets: Wallet[];
  currency: string;
  initialDirection?: DebtDirection;
  onAddDebt: (input: {
    direction: DebtDirection;
    person: string;
    amount: number;
    dueDate?: string;
    note?: string;
  }) => void;
  onDeleteDebt: (id: string) => void;
  onSettleDebt: (
    debtId: string,
    amount: number,
    opts: { date?: string; note?: string; walletId?: string; updateWallet: boolean }
  ) => void;
}

export function DebtsView({
  debts,
  wallets,
  currency,
  initialDirection = 'receivable',
  onAddDebt,
  onDeleteDebt,
  onSettleDebt,
}: DebtsViewProps) {
  const [direction, setDirection] = useState<DebtDirection>(initialDirection);
  const [showSettled, setShowSettled] = useState(false);

  // Add debt modal
  const [addOpen, setAddOpen] = useState(false);
  const [person, setPerson] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');

  // Settlement modal
  const [settling, setSettling] = useState<DebtItem | null>(null);
  const [settleAmountStr, setSettleAmountStr] = useState('');
  const [settleWalletId, setSettleWalletId] = useState(wallets[0]?.id ?? '');
  const [updateWallet, setUpdateWallet] = useState(true);
  const [settleNote, setSettleNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const getPaid = (d: DebtItem) => d.settlements.reduce((s, x) => s + x.amount, 0);
  const getRemaining = (d: DebtItem) => Math.max(0, Math.round((d.amount - getPaid(d)) * 100) / 100);

  const receivableTotal = debts
    .filter((d) => d.direction === 'receivable')
    .reduce((s, d) => s + getRemaining(d), 0);
  const payableTotal = debts
    .filter((d) => d.direction === 'payable')
    .reduce((s, d) => s + getRemaining(d), 0);

  const list = debts
    .filter((d) => d.direction === direction)
    .filter((d) => (showSettled ? true : getRemaining(d) > 0.005))
    .sort((a, b) => {
      const remA = getRemaining(a) > 0.005 ? 0 : 1;
      const remB = getRemaining(b) > 0.005 ? 0 : 1;
      if (remA !== remB) return remA - remB;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseSafeAmount(amountStr);
    if (!person.trim() || amt <= 0) return;
    onAddDebt({
      direction,
      person: person.trim(),
      amount: amt,
      dueDate: dueDate || undefined,
      note: note.trim() || undefined,
    });
    setPerson('');
    setAmountStr('');
    setDueDate('');
    setNote('');
    setAddOpen(false);
  };

  const openSettle = (d: DebtItem) => {
    const rem = getRemaining(d);
    setSettling(d);
    setSettleAmountStr(String(rem));
    setSettleWalletId(wallets[0]?.id ?? '');
    setUpdateWallet(true);
    setSettleNote('');
  };

  const handleSettleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settling) return;
    const amt = parseSafeAmount(settleAmountStr);
    if (amt <= 0) return;
    onSettleDebt(settling.id, amt, {
      date: todayISO(),
      note: settleNote.trim() || undefined,
      walletId: settleWalletId,
      updateWallet,
    });
    setSettling(null);
  };

  return (
    <div className="space-y-4">
      {/* Top 2 totals */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setDirection('receivable')}
          className={`rounded-2xl border p-4 text-right transition ${
            direction === 'receivable'
              ? 'border-[#0D6E52] bg-[#0D6E52] text-white'
              : 'border-[#DCE5E0] bg-white text-[#111A17]'
          }`}
        >
          <p className={`text-xs font-semibold ${direction === 'receivable' ? 'text-white/80' : 'text-[#52635D]'}`}>
            ليا بره (هقبضها)
          </p>
          <p className="tabular-nums font-display mt-1 text-2xl font-extrabold">
            {formatMoney(receivableTotal, currency)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setDirection('payable')}
          className={`rounded-2xl border p-4 text-right transition ${
            direction === 'payable'
              ? 'border-[#B83232] bg-[#B83232] text-white'
              : 'border-[#DCE5E0] bg-white text-[#111A17]'
          }`}
        >
          <p className={`text-xs font-semibold ${direction === 'payable' ? 'text-white/80' : 'text-[#52635D]'}`}>
            عليا (هدفعها)
          </p>
          <p className="tabular-nums font-display mt-1 text-2xl font-extrabold">
            {formatMoney(payableTotal, currency)}
          </p>
        </button>
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-between gap-3">
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold text-[#44544E]">
          <input
            type="checkbox"
            checked={showSettled}
            onChange={(e) => setShowSettled(e.target.checked)}
            className="h-4 w-4 rounded accent-[#0D6E52]"
          />
          <span>اعرض اللي اتسوى خلاص</span>
        </label>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className={`flex min-h-[48px] items-center gap-1.5 rounded-2xl px-4 text-sm font-bold text-white whitespace-nowrap ${
            direction === 'receivable'
              ? 'bg-[#0D6E52] hover:bg-[#0A5842]'
              : 'bg-[#B83232] hover:bg-[#992727]'
          }`}
        >
          <Plus size={18} />
          <span>{direction === 'receivable' ? 'إضافة ليا بره' : 'إضافة عليا'}</span>
        </button>
      </div>

      {/* Debts List */}
      {list.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE5E0] bg-white px-4 py-12 text-center">
          <p className="text-sm font-bold text-[#22302B]">
            {direction === 'receivable' ? 'مفيش فلوس ليك بره متسجلة' : 'الحمد لله — مفيش حاجة عليك متسجلة'}
          </p>
          <p className="mt-1 text-xs text-[#667771]">
            سجّل أي مبلغ بموعد استحقاق وهنبّهك قبله وتقدر تسوّيه جزء جزء أو كله مرة واحدة.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {list.map((d) => {
            const paid = getPaid(d);
            const remaining = getRemaining(d);
            const settled = remaining <= 0.005;
            const pct = d.amount > 0 ? Math.min(100, Math.round((paid / d.amount) * 100)) : 100;
            const countdown = !settled ? formatDueCountdown(d.dueDate) : null;

            return (
              <div
                key={d.id}
                className="flex flex-col gap-3 rounded-2xl border border-[#DCE5E0] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-[#111A17]">
                      {d.person}
                    </p>
                    {d.note && <p className="mt-0.5 text-xs text-[#5D6E68]">{d.note}</p>}
                  </div>
                  <div className="text-left shrink-0">
                    <p
                      className={`tabular-nums font-display text-xl font-extrabold ${
                        settled
                          ? 'text-[#0D6E52]'
                          : d.direction === 'receivable'
                            ? 'text-[#0D6E52]'
                            : 'text-[#B83232]'
                      }`}
                    >
                      {settled ? 'اتسوّى' : formatMoney(remaining, currency)}
                    </p>
                    {!settled && paid > 0 && (
                      <p className="tabular-nums text-[11px] text-[#667771]">
                        من {formatMoney(d.amount, currency)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Progress */}
                <div className="space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EBF0EE]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: d.direction === 'receivable' ? '#0D6E52' : '#B83232',
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#5D6E68]">
                    <span className="tabular-nums">اتدفع {formatMoney(paid, currency)} ({pct}%)</span>
                    {d.dueDate && (
                      <span
                        className={`flex items-center gap-1 font-semibold ${
                          countdown?.overdue
                            ? 'text-[#B83232]'
                            : countdown?.urgent
                              ? 'text-[#9B6309]'
                              : ''
                        }`}
                      >
                        <Calendar size={12} />
                        {countdown ? `${countdown.text} · ` : ''}
                        {formatShortDate(d.dueDate)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 border-t border-[#EDF2EF] pt-3">
                  {!settled ? (
                    <button
                      type="button"
                      onClick={() => openSettle(d)}
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#111A17] px-3 text-xs font-bold text-white hover:bg-[#24332E]"
                    >
                      <CheckCircle2 size={15} />
                      <span>{d.direction === 'receivable' ? 'تحصيل جزء / كله' : 'سداد جزء / كله'}</span>
                    </button>
                  ) : (
                    <span className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#EEF8F4] text-xs font-bold text-[#0D6E52]">
                      <CheckCircle2 size={15} />
                      تمت التسوية كاملة
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(d.id)}
                    aria-label="حذف"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#B83232] hover:bg-[#FDF2F2]"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {confirmDeleteId === d.id && (
                  <div className="flex items-center gap-2 rounded-xl bg-[#FDF2F2] p-2 text-xs">
                    <span className="flex-1 font-semibold text-[#8E2323]">حذف البند ده؟</span>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteDebt(d.id);
                        setConfirmDeleteId(null);
                      }}
                      className="min-h-[36px] rounded-lg bg-[#B83232] px-3 font-bold text-white"
                    >
                      احذف
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[36px] px-2 font-semibold text-[#44544E]"
                    >
                      لأ
                    </button>
                  </div>
                )}

                {d.settlements.length > 0 && (
                  <div className="rounded-xl bg-[#F6F8F7] px-3 py-2 text-[11px] text-[#52635D] space-y-1">
                    {d.settlements.slice(-3).map((st) => (
                      <div key={st.id} className="flex items-center justify-between">
                        <span>{st.note || 'دفعة'} · {formatShortDate(st.date)}</span>
                        <span className="tabular-nums font-bold">{formatMoney(st.amount, currency)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Debt Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0D1A15]/50 backdrop-blur-[2px] md:items-center md:p-4"
          onClick={() => setAddOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="animate-sheet-up w-full rounded-t-3xl bg-white p-5 pb-safe shadow-xl md:max-w-md md:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#111A17]">
                {direction === 'receivable' ? 'إضافة فلوس ليا بره' : 'إضافة فلوس عليا'}
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="إغلاق"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#52635D] hover:bg-[#F1F5F3]"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#52635D]">
                  {direction === 'receivable' ? 'عند مين؟' : 'لمين؟'}
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={person}
                  onChange={(e) => setPerson(e.target.value)}
                  placeholder="الاسم (مثلاً: أحمد، صاحب الشقة، قسط موبايل)"
                  className="min-h-[48px] w-full rounded-xl border border-[#D4DDD9] px-3.5 text-sm text-[#111A17] focus:border-[#0D6E52] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#52635D]">
                  المبلغ ({currency})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  placeholder="0"
                  className="tabular-nums min-h-[48px] w-full rounded-xl border border-[#D4DDD9] px-3.5 text-xl font-bold text-[#111A17] focus:border-[#0D6E52] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#52635D]">
                  موعد الاستحقاق (اختياري — للتنبيه)
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="tabular-nums min-h-[48px] w-full rounded-xl border border-[#D4DDD9] px-3.5 text-sm text-[#111A17] focus:border-[#0D6E52] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#52635D]">
                  ملحوظة (اختياري)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="تفاصيل سريعة"
                  className="min-h-[48px] w-full rounded-xl border border-[#D4DDD9] px-3.5 text-sm text-[#111A17] focus:border-[#0D6E52] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className={`min-h-[50px] w-full rounded-2xl text-sm font-bold text-white ${
                  direction === 'receivable'
                    ? 'bg-[#0D6E52] hover:bg-[#0A5842]'
                    : 'bg-[#B83232] hover:bg-[#992727]'
                }`}
              >
                حفظ
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Settlement Modal */}
      {settling && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0D1A15]/50 backdrop-blur-[2px] md:items-center md:p-4"
          onClick={() => setSettling(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="animate-sheet-up w-full rounded-t-3xl bg-white p-5 pb-safe shadow-xl md:max-w-md md:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111A17]">
                  {settling.direction === 'receivable'
                    ? `تحصيل من ${settling.person}`
                    : `سداد لـ ${settling.person}`}
                </h2>
                <p className="tabular-nums text-xs text-[#5D6E68]">
                  المتبقي: {formatMoney(getRemaining(settling), currency)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettling(null)}
                aria-label="إغلاق"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#52635D] hover:bg-[#F1F5F3]"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSettleSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#52635D]">
                  المبلغ اللي اتسوّى ({currency})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  autoFocus
                  required
                  value={settleAmountStr}
                  onChange={(e) => setSettleAmountStr(e.target.value)}
                  className="tabular-nums min-h-[48px] w-full rounded-xl border border-[#D4DDD9] px-3.5 text-xl font-bold text-[#111A17] focus:border-[#0D6E52] focus:outline-none"
                />
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSettleAmountStr(String(Math.round((getRemaining(settling) / 2) * 100) / 100))}
                    className="min-h-[38px] flex-1 rounded-xl border border-[#DCE5E0] text-xs font-bold text-[#33443E]"
                  >
                    النص
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettleAmountStr(String(getRemaining(settling)))}
                    className="min-h-[38px] flex-1 rounded-xl border border-[#DCE5E0] text-xs font-bold text-[#0D6E52]"
                  >
                    المبلغ كله
                  </button>
                </div>
              </div>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl bg-[#F5F8F6] px-3 py-2 text-xs font-medium text-[#33443E]">
                <input
                  type="checkbox"
                  checked={updateWallet}
                  onChange={(e) => setUpdateWallet(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0D6E52]"
                />
                <span>
                  {settling.direction === 'receivable'
                    ? 'زوّد المحفظة وسجّلها في السجل تلقائي'
                    : 'اخصم من المحفظة وسجّلها في السجل تلقائي'}
                </span>
              </label>

              {updateWallet && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#52635D]">المحفظة</label>
                  <select
                    value={settleWalletId}
                    onChange={(e) => setSettleWalletId(e.target.value)}
                    className="min-h-[48px] w-full rounded-xl border border-[#D4DDD9] bg-white px-3.5 text-sm font-medium text-[#111A17]"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatMoney(w.balance, currency)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <input
                type="text"
                value={settleNote}
                onChange={(e) => setSettleNote(e.target.value)}
                placeholder="ملحوظة اختيارية (مثلاً: دفعة أولى)"
                className="min-h-[46px] w-full rounded-xl border border-[#D4DDD9] px-3.5 text-sm text-[#111A17]"
              />

              <button
                type="submit"
                className="min-h-[50px] w-full rounded-2xl bg-[#0D6E52] text-sm font-bold text-white hover:bg-[#0A5842]"
              >
                تأكيد التسوية
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
