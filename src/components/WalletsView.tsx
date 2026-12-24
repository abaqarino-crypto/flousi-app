import { useState } from 'react';
import {
  ArrowLeftRight,
  Banknote,
  CreditCard,
  Landmark,
  PencilLine,
  Plus,
  Smartphone,
  Trash2,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import { WALLET_COLORS } from '../data/defaults';
import { Wallet, WalletKind } from '../types';
import { formatMoney, parseSignedAmount } from '../utils/format';

interface WalletsViewProps {
  wallets: Wallet[];
  currency: string;
  onAddWallet: (w: Omit<Wallet, 'id' | 'createdAt'>) => void;
  onUpdateWallet: (id: string, patch: Partial<Omit<Wallet, 'id' | 'createdAt'>>) => void;
  onDeleteWallet: (id: string) => void;
  onAdjustWallet: (w: Wallet) => void;
  onStartTransfer: (fromWalletId?: string) => void;
}

const KIND_LABELS: Record<WalletKind, string> = {
  cash: 'كاش',
  ewallet: 'محفظة موبايل / تطبيق',
  bank: 'حساب بنكي',
  card: 'بطاقة',
  other: 'تانية',
};

function WalletKindIcon({ kind, size = 20 }: { kind: WalletKind; size?: number }) {
  switch (kind) {
    case 'cash':
      return <Banknote size={size} />;
    case 'ewallet':
      return <Smartphone size={size} />;
    case 'bank':
      return <Landmark size={size} />;
    case 'card':
      return <CreditCard size={size} />;
    default:
      return <WalletIcon size={size} />;
  }
}

export function WalletsView({
  wallets,
  currency,
  onAddWallet,
  onUpdateWallet,
  onDeleteWallet,
  onAdjustWallet,
  onStartTransfer,
}: WalletsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<WalletKind>('ewallet');
  const [balanceStr, setBalanceStr] = useState('');
  const [color, setColor] = useState(WALLET_COLORS[0]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const total = wallets.reduce((s, w) => s + w.balance, 0);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setKind('ewallet');
    setBalanceStr('');
    setColor(WALLET_COLORS[wallets.length % WALLET_COLORS.length]);
    setModalOpen(true);
  };

  const openEdit = (w: Wallet) => {
    setEditing(w);
    setName(w.name);
    setKind(w.kind);
    setBalanceStr(String(w.balance));
    setColor(w.color);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const bal = parseSignedAmount(balanceStr);
    if (editing) {
      onUpdateWallet(editing.id, { name: cleanName, kind, color, isCash: kind === 'cash' });
    } else {
      onAddWallet({
        name: cleanName,
        kind,
        balance: bal,
        color,
        isCash: kind === 'cash',
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <section className="flex flex-col gap-4 rounded-3xl bg-white border border-[#DCE5E0] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#52635D]">إجمالي كل المحافظ والكاش</p>
          <p className="tabular-nums font-display mt-1 text-3xl font-extrabold text-[#111A17]">
            {formatMoney(total, currency)}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            onClick={() => onStartTransfer()}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-[#CEDAD4] bg-[#F5F8F6] px-4 text-sm font-bold text-[#1E5B7A] hover:bg-[#EAF1F5] whitespace-nowrap"
          >
            <ArrowLeftRight size={17} />
            <span>تحويل</span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[#0D6E52] px-4 text-sm font-bold text-white hover:bg-[#0A5842] whitespace-nowrap"
          >
            <Plus size={18} />
            <span>محفظة جديدة</span>
          </button>
        </div>
      </section>

      {/* Wallets Grid */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {wallets.map((w) => (
          <div
            key={w.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCE5E0] bg-white p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white"
                  style={{ backgroundColor: w.color }}
                >
                  <WalletKindIcon kind={w.kind} size={22} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-bold text-[#111A17]">
                    {w.name}
                  </p>
                  <p className="text-xs text-[#5D6E68]">{KIND_LABELS[w.kind]}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openEdit(w)}
                aria-label={`تعديل ${w.name}`}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#52635D] hover:bg-[#F1F5F3]"
              >
                <PencilLine size={17} />
              </button>
            </div>

            <div>
              <p
                className={`tabular-nums font-display text-2xl font-extrabold ${
                  w.balance < 0 ? 'text-[#B83232]' : 'text-[#111A17]'
                }`}
              >
                {formatMoney(w.balance, currency)}
              </p>
            </div>

            <div className="flex items-center gap-2 border-t border-[#EDF2EF] pt-3">
              <button
                type="button"
                onClick={() => onAdjustWallet(w)}
                className="min-h-[44px] flex-1 rounded-xl bg-[#F2F6F4] px-3 text-xs font-bold text-[#0D6E52] hover:bg-[#E5F0EC]"
              >
                تعديل الرصيد
              </button>
              <button
                type="button"
                onClick={() => onStartTransfer(w.id)}
                className="min-h-[44px] flex-1 rounded-xl bg-[#F2F6F8] px-3 text-xs font-bold text-[#1E5B7A] hover:bg-[#E6EEF3]"
              >
                تحويل منها
              </button>
              {wallets.length > 1 && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(w.id)}
                  aria-label="حذف المحفظة"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#B83232] hover:bg-[#FDF2F2]"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            {confirmDeleteId === w.id && (
              <div className="flex items-center gap-2 rounded-xl bg-[#FDF2F2] p-2.5 text-xs">
                <span className="flex-1 font-semibold text-[#8E2323]">
                  هتحذف «{w.name}» من القايمة؟
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteWallet(w.id);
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
                  إلغاء
                </button>
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Add / Edit Wallet Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0D1A15]/50 backdrop-blur-[2px] md:items-center md:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="animate-sheet-up w-full rounded-t-3xl bg-white p-5 pb-safe shadow-xl md:max-w-md md:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#111A17]">
                {editing ? 'تعديل المحفظة' : 'إضافة محفظة جديدة'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="إغلاق"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#52635D] hover:bg-[#F1F5F3]"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#52635D]">اسم المحفظة</label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً: أورانج كاش، تيلدا، CIB، دولاب البيت"
                  className="min-h-[48px] w-full rounded-xl border border-[#D4DDD9] px-3.5 text-sm text-[#111A17] focus:border-[#0D6E52] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#52635D]">النوع</label>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as WalletKind)}
                  className="min-h-[48px] w-full rounded-xl border border-[#D4DDD9] bg-white px-3.5 text-sm font-medium text-[#111A17] focus:border-[#0D6E52] focus:outline-none"
                >
                  {(Object.keys(KIND_LABELS) as WalletKind[]).map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              {!editing && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#52635D]">
                    الرصيد الحالي ({currency})
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={balanceStr}
                    onChange={(e) => setBalanceStr(e.target.value)}
                    placeholder="0"
                    className="tabular-nums min-h-[48px] w-full rounded-xl border border-[#D4DDD9] px-3.5 text-lg font-bold text-[#111A17] focus:border-[#0D6E52] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#52635D]">اللون</label>
                <div className="flex flex-wrap gap-2">
                  {WALLET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={`لون ${c}`}
                      className={`h-10 w-10 rounded-full transition ${
                        color === c ? 'ring-2 ring-offset-2 ring-[#111A17]' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="min-h-[50px] w-full rounded-2xl bg-[#0D6E52] text-sm font-bold text-white hover:bg-[#0A5842]"
              >
                {editing ? 'حفظ التعديلات' : 'إضافة المحفظة'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
