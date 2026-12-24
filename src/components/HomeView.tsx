import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Clock,
  PencilLine,
  Plus,
  Zap,
} from 'lucide-react';
import {
  Category,
  DebtItem,
  DeferredExpense,
  Shortcut,
  TabId,
  Transaction,
  Wallet,
} from '../types';
import {
  currentMonthKey,
  daysUntil,
  formatDateArabic,
  formatDueCountdown,
  formatMoney,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface HomeViewProps {
  wallets: Wallet[];
  transactions: Transaction[];
  categories: Category[];
  deferred: DeferredExpense[];
  debts: DebtItem[];
  shortcuts: Shortcut[];
  currency: string;
  monthlyBudget: number;
  reminderDays: number;
  onOpenQuickEntry: (opts?: {
    type?: 'expense' | 'income' | 'transfer';
    prefill?: {
      type?: 'expense' | 'income';
      amount?: number;
      walletId?: string;
      categoryId?: string;
      note?: string;
    };
  }) => void;
  onQuickLogShortcut: (sc: Shortcut) => void;
  onAdjustWallet: (wallet: Wallet) => void;
  onEditTx: (tx: Transaction) => void;
  onNavigate: (tab: TabId, subView?: string) => void;
  onCompleteDeferred: (item: DeferredExpense) => void;
}

export function HomeView({
  wallets,
  transactions,
  categories,
  deferred,
  debts,
  shortcuts,
  currency,
  monthlyBudget,
  reminderDays,
  onOpenQuickEntry,
  onQuickLogShortcut,
  onAdjustWallet,
  onEditTx,
  onNavigate,
  onCompleteDeferred,
}: HomeViewProps) {
  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);
  const cashWallet = wallets.find((w) => w.isCash) ?? wallets.find((w) => w.kind === 'cash');
  const cashBalance = cashWallet ? cashWallet.balance : 0;

  // Debts remaining
  const getRemaining = (d: DebtItem) => {
    const paid = d.settlements.reduce((s, x) => s + x.amount, 0);
    return Math.max(0, Math.round((d.amount - paid) * 100) / 100);
  };

  const openDebts = debts.filter((d) => getRemaining(d) > 0.005);
  const receivableTotal = openDebts
    .filter((d) => d.direction === 'receivable')
    .reduce((s, d) => s + getRemaining(d), 0);
  const payableTotal = openDebts
    .filter((d) => d.direction === 'payable')
    .reduce((s, d) => s + getRemaining(d), 0);

  const projectedNet = totalBalance + receivableTotal - payableTotal;

  // Urgent debts due within reminderDays or overdue
  const urgentDebts = openDebts
    .map((d) => ({ debt: d, remaining: getRemaining(d), days: daysUntil(d.dueDate) }))
    .filter((x) => x.days !== null && x.days <= reminderDays)
    .sort((a, b) => (a.days ?? 999) - (b.days ?? 999));

  // Monthly summary
  const monthKey = currentMonthKey();
  const monthTxs = transactions.filter((t) => t.date.startsWith(monthKey));
  const monthIncome = monthTxs
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const monthExpense = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const budgetPct = monthlyBudget > 0 ? Math.round((monthExpense / monthlyBudget) * 100) : 0;
  const budgetOver = monthlyBudget > 0 && monthExpense > monthlyBudget;
  const budgetWarn = monthlyBudget > 0 && !budgetOver && budgetPct >= 80;

  const recentTxs = transactions.slice(0, 5);
  const getCat = (id?: string) => categories.find((c) => c.id === id);
  const getWallet = (id?: string) => wallets.find((w) => w.id === id);

  return (
    <div className="space-y-4">
      {/* Main Hero Balance Block */}
      <section className="rounded-3xl bg-[#0D6E52] p-5 text-white shadow-sm lg:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-white/80">معايا كام إجمالي (كل المحافظ والكاش)</p>
            <h1 className="tabular-nums font-display mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">
              {formatMoney(totalBalance, currency)}
            </h1>
            <p className="mt-2 text-xs text-white/75">
              متوزعة على {wallets.length} {wallets.length === 1 ? 'محفظة' : wallets.length === 2 ? 'محفظتين' : 'محافظ'}
              {cashWallet ? ` · كاش جيبك: ${formatMoney(cashBalance, currency)}` : ''}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-2.5">
            <button
              type="button"
              onClick={() => onOpenQuickEntry({ type: 'expense' })}
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-bold text-[#0D6E52] hover:bg-[#F1F8F5] active:scale-[0.98] transition whitespace-nowrap"
            >
              <Plus size={18} strokeWidth={2.5} />
              <span>سجّل مصروف</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickEntry({ type: 'income' })}
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-white/15 px-5 text-sm font-bold text-white hover:bg-white/25 active:scale-[0.98] transition whitespace-nowrap"
            >
              <ArrowDownLeft size={18} />
              <span>سجّل دخل</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Key Summary Figures */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* Pocket Cash quick adjust */}
        <button
          type="button"
          onClick={() => (cashWallet ? onAdjustWallet(cashWallet) : onNavigate('wallets'))}
          className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl border border-[#DCE5E0] bg-white p-4 text-right hover:border-[#0D6E52]/40 active:scale-[0.99] transition"
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#52635D]">كاش جيبك</span>
            <PencilLine size={15} className="text-[#0D6E52]" />
          </div>
          <div>
            <p className="tabular-nums font-display text-xl font-extrabold text-[#111A17]">
              {formatMoney(cashBalance, currency)}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[#0D6E52]">دوس للتعديل السريع</p>
          </div>
        </button>

        {/* Receivable */}
        <button
          type="button"
          onClick={() => onNavigate('debts', 'receivable')}
          className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl border border-[#DCE5E0] bg-white p-4 text-right hover:border-[#0D6E52]/40 active:scale-[0.99] transition"
        >
          <span className="text-xs font-semibold text-[#52635D]">ليا بره</span>
          <div>
            <p className="tabular-nums font-display text-xl font-extrabold text-[#0D6E52]">
              {formatMoney(receivableTotal, currency)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#667771]">
              {openDebts.filter((d) => d.direction === 'receivable').length} بند مفتوح
            </p>
          </div>
        </button>

        {/* Payable */}
        <button
          type="button"
          onClick={() => onNavigate('debts', 'payable')}
          className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl border border-[#DCE5E0] bg-white p-4 text-right hover:border-[#B83232]/40 active:scale-[0.99] transition"
        >
          <span className="text-xs font-semibold text-[#52635D]">عليا</span>
          <div>
            <p className="tabular-nums font-display text-xl font-extrabold text-[#B83232]">
              {formatMoney(payableTotal, currency)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#667771]">
              {openDebts.filter((d) => d.direction === 'payable').length} بند مفتوح
            </p>
          </div>
        </button>

        {/* Projected Net */}
        <div className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl border border-[#DCE5E0] bg-[#EEF4F1] p-4 text-right">
          <span className="text-xs font-semibold text-[#3B4E47]">لو قبضت ودفعت كله</span>
          <div>
            <p
              className={`tabular-nums font-display text-xl font-extrabold ${
                projectedNet < 0 ? 'text-[#B83232]' : 'text-[#111A17]'
              }`}
            >
              {formatMoney(projectedNet, currency)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#52635D]">الصافي اللي هيفضل معاك</p>
          </div>
        </div>
      </section>

      {/* Smart Alerts: Due debts & Deferred queue */}
      {(urgentDebts.length > 0 || deferred.length > 0) && (
        <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {urgentDebts.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('debts')}
              className="flex items-start gap-3 rounded-2xl border border-[#EBC9C9] bg-[#FDF4F4] p-4 text-right hover:bg-[#FCECEC] transition"
            >
              <AlertTriangle size={20} className="mt-0.5 shrink-0 text-[#B83232]" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#8E2323]">
                  تنبيه مواعيد استحقاق ({urgentDebts.length})
                </p>
                <div className="mt-1 space-y-1">
                  {urgentDebts.slice(0, 2).map(({ debt, remaining }) => {
                    const countdown = formatDueCountdown(debt.dueDate);
                    return (
                      <p key={debt.id} className="truncate text-xs text-[#6B2D2D]">
                        {debt.direction === 'receivable' ? 'ليك عند' : 'عليك لـ'} {debt.person}:{' '}
                        <span className="tabular-nums font-bold">{formatMoney(remaining, currency)}</span>
                        {countdown ? ` · ${countdown.text}` : ''}
                      </p>
                    );
                  })}
                </div>
              </div>
            </button>
          )}

          {deferred.length > 0 && (
            <div className="rounded-2xl border border-[#E5D3A1] bg-[#FDF8EC] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#7A4E08]">
                  <Clock size={18} />
                  <p className="text-sm font-bold">
                    مصاريف مؤجلة لسه متسجلتش ({deferred.length})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('history', 'deferred')}
                  className="text-xs font-bold text-[#8A5A0A] underline underline-offset-4 whitespace-nowrap"
                >
                  شوف الكل
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {deferred.slice(0, 2).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCompleteDeferred(item)}
                    className="flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E2CA8C] bg-white px-3 text-xs font-bold text-[#3E2C0B] hover:bg-[#FAF0D7]"
                  >
                    <span className="max-w-[140px] truncate">{item.note}</span>
                    {item.amount ? (
                      <span className="tabular-nums text-[#8A5A0A]">
                        {formatMoney(item.amount, currency)}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Quick Shortcuts */}
      {shortcuts.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#22302B]">
              <Zap size={16} className="text-[#B4690E]" />
              <span>اختصارات سريعة (ضغطة واحدة)</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('settings', 'shortcuts')}
              className="text-xs font-semibold text-[#0D6E52] hover:underline"
            >
              تعديل
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {shortcuts.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => onQuickLogShortcut(sc)}
                className="flex min-h-[48px] shrink-0 items-center gap-2 rounded-2xl border border-[#DCE5E0] bg-white px-3.5 text-right hover:border-[#0D6E52] active:scale-[0.97] transition"
              >
                <CategoryIcon
                  name={getCat(sc.categoryId)?.icon || 'zap'}
                  size={16}
                  className={sc.type === 'income' ? 'text-[#0D6E52]' : 'text-[#C2591A]'}
                />
                <span className="text-sm font-bold text-[#111A17] whitespace-nowrap">{sc.label}</span>
                {sc.amount ? (
                  <span className="tabular-nums text-xs font-semibold text-[#52635D] whitespace-nowrap">
                    {formatMoney(sc.amount, currency)}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Bottom 2-column Desktop Split: Monthly Summary + Recent Transactions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Monthly Summary */}
        <section className="rounded-2xl border border-[#DCE5E0] bg-white p-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#111A17]">ملخص الشهر ده</h2>
            <button
              type="button"
              onClick={() => onNavigate('history', 'summary')}
              className="text-xs font-bold text-[#0D6E52] hover:underline"
            >
              التفاصيل والميزانية
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#F3F7F5] p-2.5">
              <p className="text-[11px] font-medium text-[#52635D]">دخل</p>
              <p className="tabular-nums mt-0.5 text-sm font-extrabold text-[#0D6E52]">
                {formatMoney(monthIncome, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F9F4F4] p-2.5">
              <p className="text-[11px] font-medium text-[#52635D]">مصروف</p>
              <p className="tabular-nums mt-0.5 text-sm font-extrabold text-[#B83232]">
                {formatMoney(monthExpense, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F4F6F5] p-2.5">
              <p className="text-[11px] font-medium text-[#52635D]">الفرق</p>
              <p
                className={`tabular-nums mt-0.5 text-sm font-extrabold ${
                  monthIncome - monthExpense < 0 ? 'text-[#B83232]' : 'text-[#111A17]'
                }`}
              >
                {formatMoney(monthIncome - monthExpense, currency)}
              </p>
            </div>
          </div>

          {monthlyBudget > 0 ? (
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#33443E]">
                  {budgetOver
                    ? `عدّيت الميزانية بـ ${formatMoney(monthExpense - monthlyBudget, currency)}`
                    : budgetWarn
                      ? `قرّبت من الميزانية (${budgetPct}%)`
                      : `المتبقي من الميزانية: ${formatMoney(monthlyBudget - monthExpense, currency)}`}
                </span>
                <span className="tabular-nums font-bold text-[#52635D]">
                  {formatMoney(monthlyBudget, currency)}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E9EFEC]">
                <div
                  className={`h-full rounded-full transition-all ${
                    budgetOver
                      ? 'bg-[#B83232]'
                      : budgetWarn
                        ? 'bg-[#C97E10]'
                        : 'bg-[#0D6E52]'
                  }`}
                  style={{ width: `${Math.min(100, budgetPct)}%` }}
                />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('settings', 'budget')}
              className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-dashed border-[#BDCAC4] bg-[#F7FAF8] text-xs font-bold text-[#0D6E52] hover:bg-[#EEF5F2]"
            >
              حدّد ميزانية شهرية عشان أنبّهك لو قرّبت تخلص
            </button>
          )}
        </section>

        {/* Recent Transactions */}
        <section className="rounded-2xl border border-[#DCE5E0] bg-white p-4 lg:col-span-7">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#111A17]">آخر العمليات</h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-bold text-[#0D6E52] hover:underline"
            >
              السجل كله
            </button>
          </div>

          {recentTxs.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F6F8F7] px-4 py-8 text-center">
              <p className="text-sm font-bold text-[#22302B]">لسه مفيش عمليات متسجلة</p>
              <p className="mt-1 text-xs text-[#5D6E68]">
                دوس «سجّل مصروف» أو اختار اختصار فوق عشان تبدأ في ثانيتين.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF2EF]">
              {recentTxs.map((tx) => {
                const cat = getCat(tx.categoryId);
                const w = getWallet(tx.walletId);
                const toW = getWallet(tx.toWalletId);
                const isExp = tx.type === 'expense';
                const isTr = tx.type === 'transfer';

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onEditTx(tx)}
                    className="flex min-h-[60px] w-full items-center gap-3 py-2.5 text-right hover:bg-[#F7FAF8] rounded-xl px-1.5 -mx-1.5 transition"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isTr
                          ? 'bg-[#EAF1F5] text-[#1E5B7A]'
                          : isExp
                            ? 'bg-[#FAF0F0] text-[#B83232]'
                            : 'bg-[#ECF6F2] text-[#0D6E52]'
                      }`}
                    >
                      {isTr ? (
                        <ArrowLeftRight size={18} />
                      ) : cat ? (
                        <CategoryIcon name={cat.icon} size={18} />
                      ) : isExp ? (
                        <ArrowUpRight size={18} />
                      ) : (
                        <ArrowDownLeft size={18} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#111A17]">
                        {tx.note || (isTr ? 'تحويل' : cat?.name || 'عملية')}
                      </p>
                      <p className="truncate text-xs text-[#5D6E68]">
                        {isTr
                          ? `${w?.name ?? ''} ← ${toW?.name ?? ''}`
                          : `${cat?.name ?? ''} · ${w?.name ?? ''}`}{' '}
                        · {formatDateArabic(tx.date)}
                      </p>
                    </div>

                    <span
                      className={`tabular-nums shrink-0 text-sm font-extrabold ${
                        isTr
                          ? 'text-[#1E5B7A]'
                          : isExp
                            ? 'text-[#B83232]'
                            : 'text-[#0D6E52]'
                      }`}
                    >
                      {isTr
                        ? formatMoney(tx.amount, currency)
                        : formatMoney(isExp ? -tx.amount : tx.amount, currency, true)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
