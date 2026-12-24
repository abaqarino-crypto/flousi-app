import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Category,
  DeferredExpense,
  Transaction,
  Wallet,
} from '../types';
import {
  currentMonthKey,
  formatDateArabic,
  formatMoney,
  formatMonthLabel,
  parseSafeAmount,
  shiftMonth,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

export type HistorySubTab = 'log' | 'deferred' | 'summary';

interface HistoryViewProps {
  subTab: HistorySubTab;
  onSubTabChange: (tab: HistorySubTab) => void;
  transactions: Transaction[];
  deferred: DeferredExpense[];
  wallets: Wallet[];
  categories: Category[];
  currency: string;
  monthlyBudget: number;
  onEditTx: (tx: Transaction) => void;
  onAddDeferred: (item: Omit<DeferredExpense, 'id' | 'createdAt'>) => void;
  onDeleteDeferred: (id: string) => void;
  onCompleteDeferred: (item: DeferredExpense) => void;
  onOpenBudgetSettings: () => void;
}

export function HistoryView({
  subTab,
  onSubTabChange,
  transactions,
  deferred,
  wallets,
  categories,
  currency,
  monthlyBudget,
  onEditTx,
  onAddDeferred,
  onDeleteDeferred,
  onCompleteDeferred,
  onOpenBudgetSettings,
}: HistoryViewProps) {
  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [walletFilter, setWalletFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Inline quick deferred input
  const [defNote, setDefNote] = useState('');
  const [defAmount, setDefAmount] = useState('');

  const getCat = (id?: string) => categories.find((c) => c.id === id);
  const getWallet = (id?: string) => wallets.find((w) => w.id === id);

  const monthTxs = useMemo(
    () =>
      transactions
        .filter((t) => t.date.startsWith(monthKey))
        .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date))),
    [transactions, monthKey]
  );

  const filteredTxs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return monthTxs.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (walletFilter !== 'all' && t.walletId !== walletFilter && t.toWalletId !== walletFilter) return false;
      if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) return false;
      if (!q) return true;
      const catName = getCat(t.categoryId)?.name.toLowerCase() ?? '';
      const wName = getWallet(t.walletId)?.name.toLowerCase() ?? '';
      const toWName = getWallet(t.toWalletId)?.name.toLowerCase() ?? '';
      return (
        t.note.toLowerCase().includes(q) ||
        catName.includes(q) ||
        wName.includes(q) ||
        toWName.includes(q) ||
        String(t.amount).includes(q)
      );
    });
  }, [monthTxs, query, typeFilter, walletFilter, categoryFilter, categories, wallets]);

  // Group by date
  const groupedByDate = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of filteredTxs) {
      const list = map.get(tx.date) ?? [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredTxs]);

  // Summary calculations
  const summary = useMemo(() => {
    const income = monthTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = monthTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const net = income - expense;

    const byCat = new Map<string, number>();
    for (const tx of monthTxs) {
      if (tx.type !== 'expense') continue;
      const key = tx.categoryId || 'uncat';
      byCat.set(key, (byCat.get(key) ?? 0) + tx.amount);
    }
    const catBreakdown = Array.from(byCat.entries())
      .map(([catId, total]) => ({
        catId,
        cat: categories.find((c) => c.id === catId),
        total,
        pct: expense > 0 ? Math.round((total / expense) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const [y, m] = monthKey.split('-').map(Number);
    const now = new Date();
    const isCurrentMonth = monthKey === currentMonthKey();
    const daysElapsed = isCurrentMonth ? Math.max(1, now.getDate()) : new Date(y, m, 0).getDate();
    const dailyAvg = Math.round(expense / daysElapsed);

    return { income, expense, net, catBreakdown, dailyAvg, count: monthTxs.length };
  }, [monthTxs, categories, monthKey]);

  const handleQuickAddDeferred = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNote = defNote.trim();
    const amt = parseSafeAmount(defAmount);
    if (!cleanNote && amt <= 0) return;
    onAddDeferred({
      note: cleanNote || 'مصروف مؤجل',
      amount: amt > 0 ? amt : undefined,
    });
    setDefNote('');
    setDefAmount('');
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#E9EFEC] p-1">
        {(
          [
            { id: 'log', label: 'السجل الشهري' },
            { id: 'deferred', label: `مؤجلة (${deferred.length})` },
            { id: 'summary', label: 'ملخص وميزانية' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSubTabChange(tab.id)}
            className={`min-h-[44px] rounded-xl px-2 text-xs font-bold transition-colors whitespace-nowrap sm:text-sm ${
              subTab === tab.id
                ? 'bg-white text-[#0D6E52] shadow-sm'
                : 'text-[#44544E] hover:text-[#111A17]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Month selector for Log & Summary */}
      {subTab !== 'deferred' && (
        <div className="flex items-center justify-between rounded-2xl border border-[#DCE5E0] bg-white px-2 py-1.5">
          <button
            type="button"
            onClick={() => setMonthKey((m) => shiftMonth(m, -1))}
            aria-label="الشهر اللي فات"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#33443E] hover:bg-[#F1F5F3]"
          >
            <ChevronRight size={20} />
          </button>
          <span className="font-display text-base font-bold text-[#111A17]">
            {formatMonthLabel(monthKey)}
          </span>
          <button
            type="button"
            onClick={() => setMonthKey((m) => shiftMonth(m, 1))}
            aria-label="الشهر الجاي"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#33443E] hover:bg-[#F1F5F3]"
          >
            <ChevronLeft size={20} />
          </button>
        </div>
      )}

      {/* LOG TAB */}
      {subTab === 'log' && (
        <div className="space-y-3">
          {/* Search & Filters */}
          <div className="space-y-2 rounded-2xl border border-[#DCE5E0] bg-white p-3">
            <div className="relative">
              <Search size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#73847E]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="دوّر بالملحوظة أو المبلغ أو التصنيف..."
                className="min-h-[46px] w-full rounded-xl border border-[#DCE5E0] bg-[#F8FAF9] pr-10 pl-9 text-sm text-[#111A17] placeholder:text-[#8A9A94] focus:border-[#0D6E52] focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#52635D] hover:bg-[#E9EFEC]"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                aria-label="نوع العملية"
                className="min-h-[42px] rounded-xl border border-[#DCE5E0] bg-white px-2.5 text-xs font-semibold text-[#22302B] focus:border-[#0D6E52] focus:outline-none"
              >
                <option value="all">كل الأنواع</option>
                <option value="expense">مصروف</option>
                <option value="income">دخل</option>
                <option value="transfer">تحويل</option>
              </select>

              <select
                value={walletFilter}
                onChange={(e) => setWalletFilter(e.target.value)}
                aria-label="المحفظة"
                className="min-h-[42px] rounded-xl border border-[#DCE5E0] bg-white px-2.5 text-xs font-semibold text-[#22302B] focus:border-[#0D6E52] focus:outline-none"
              >
                <option value="all">كل المحافظ</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="التصنيف"
                className="min-h-[42px] rounded-xl border border-[#DCE5E0] bg-white px-2.5 text-xs font-semibold text-[#22302B] focus:border-[#0D6E52] focus:outline-none"
              >
                <option value="all">كل التصنيفات</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Grouped transaction list */}
          {groupedByDate.length === 0 ? (
            <div className="rounded-2xl border border-[#DCE5E0] bg-white px-4 py-12 text-center">
              <p className="text-sm font-bold text-[#22302B]">مفيش عمليات مطابقة في الشهر ده</p>
              <p className="mt-1 text-xs text-[#667771]">
                {query || typeFilter !== 'all' || walletFilter !== 'all' || categoryFilter !== 'all'
                  ? 'جرّب تمسح البحث أو تغير الفلتر.'
                  : 'أول ما تسجل مصروف أو دخل هيظهر هنا مرتّب بالأيام.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {groupedByDate.map(([dateStr, items]) => {
                const dayNet = items.reduce(
                  (s, t) => (t.type === 'expense' ? s - t.amount : t.type === 'income' ? s + t.amount : s),
                  0
                );
                return (
                  <div key={dateStr} className="overflow-hidden rounded-2xl border border-[#DCE5E0] bg-white">
                    <div className="flex items-center justify-between border-b border-[#EDF2EF] bg-[#F7FAF8] px-4 py-2 text-xs">
                      <span className="font-bold text-[#33443E]">{formatDateArabic(dateStr)}</span>
                      {Math.abs(dayNet) >= 0.01 && (
                        <span
                          className={`tabular-nums font-bold ${
                            dayNet < 0 ? 'text-[#B83232]' : 'text-[#0D6E52]'
                          }`}
                        >
                          {formatMoney(dayNet, currency, true)}
                        </span>
                      )}
                    </div>
                    <div className="divide-y divide-[#EDF2EF]">
                      {items.map((tx) => {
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
                            className="flex min-h-[62px] w-full items-center gap-3 px-4 py-2.5 text-right hover:bg-[#F7FAF8] transition"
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
                                  : `${cat?.name ?? 'عام'} · ${w?.name ?? ''}`}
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
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DEFERRED TAB */}
      {subTab === 'deferred' && (
        <div className="space-y-3">
          <form
            onSubmit={handleQuickAddDeferred}
            className="rounded-2xl border border-[#E5D3A1] bg-[#FDF8EC] p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-[#7A4E08]">
              <Clock size={18} />
              <p className="font-display text-sm font-bold">
                مستعجل؟ سيب كلمة هنا ومتنساش المصروف
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={defNote}
                onChange={(e) => setDefNote(e.target.value)}
                placeholder="صرفت على إيه؟ (مثلاً: تاكسي، صيدلية)"
                className="min-h-[48px] flex-1 rounded-xl border border-[#E2CA8C] bg-white px-3.5 text-sm text-[#111A17] placeholder:text-[#9C8B69] focus:border-[#B4690E] focus:outline-none"
              />
              <input
                type="text"
                inputMode="decimal"
                value={defAmount}
                onChange={(e) => setDefAmount(e.target.value)}
                placeholder={`المبلغ (${currency})`}
                className="tabular-nums min-h-[48px] w-full rounded-xl border border-[#E2CA8C] bg-white px-3.5 text-sm text-[#111A17] placeholder:text-[#9C8B69] focus:border-[#B4690E] focus:outline-none sm:w-32"
              />
              <button
                type="submit"
                className="flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#9B6309] px-5 text-sm font-bold text-white hover:bg-[#825206]"
              >
                <Plus size={18} />
                <span>أضف</span>
              </button>
            </div>
          </form>

          {deferred.length === 0 ? (
            <div className="rounded-2xl border border-[#DCE5E0] bg-white px-4 py-12 text-center">
              <p className="text-sm font-bold text-[#22302B]">كل مصاريفك متسجلة — مفيش حاجة مؤجلة</p>
              <p className="mt-1 text-xs text-[#667771]">
                لما تكون مستعجل دوس «أجّلها» من شاشة التسجيل السريع وهتلاقيها هنا.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {deferred.map((item) => {
                const cat = getCat(item.categoryId);
                const w = getWallet(item.walletId);
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-2xl border border-[#DCE5E0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#111A17]">{item.note}</p>
                      <p className="mt-0.5 text-xs text-[#5D6E68]">
                        {item.amount ? formatMoney(item.amount, currency) : 'بدون مبلغ لسه'}
                        {cat ? ` · ${cat.name}` : ''}
                        {w ? ` · ${w.name}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onCompleteDeferred(item)}
                        className="min-h-[44px] flex-1 rounded-xl bg-[#0D6E52] px-4 text-xs font-bold text-white hover:bg-[#0A5842] sm:flex-none whitespace-nowrap"
                      >
                        سجّلها دلوقتي
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDeferred(item.id)}
                        aria-label="حذف"
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5EAE7] text-[#B83232] hover:bg-[#FDF2F2]"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUMMARY & BUDGET TAB */}
      {subTab === 'summary' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#DCE5E0] bg-white p-4">
              <p className="text-xs font-medium text-[#52635D]">إجمالي الدخل</p>
              <p className="tabular-nums font-display mt-1 text-xl font-extrabold text-[#0D6E52]">
                {formatMoney(summary.income, currency)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DCE5E0] bg-white p-4">
              <p className="text-xs font-medium text-[#52635D]">إجمالي المصروف</p>
              <p className="tabular-nums font-display mt-1 text-xl font-extrabold text-[#B83232]">
                {formatMoney(summary.expense, currency)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DCE5E0] bg-white p-4">
              <p className="text-xs font-medium text-[#52635D]">صافي الشهر</p>
              <p
                className={`tabular-nums font-display mt-1 text-xl font-extrabold ${
                  summary.net < 0 ? 'text-[#B83232]' : 'text-[#111A17]'
                }`}
              >
                {formatMoney(summary.net, currency, true)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DCE5E0] bg-white p-4">
              <p className="text-xs font-medium text-[#52635D]">متوسط الصرف اليومي</p>
              <p className="tabular-nums font-display mt-1 text-xl font-extrabold text-[#111A17]">
                {formatMoney(summary.dailyAvg, currency)}
              </p>
            </div>
          </div>

          {/* Monthly Budget Card */}
          <div className="rounded-2xl border border-[#DCE5E0] bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#111A17]">الميزانية الشهرية</h3>
              <button
                type="button"
                onClick={onOpenBudgetSettings}
                className="text-xs font-bold text-[#0D6E52] hover:underline"
              >
                {monthlyBudget > 0 ? 'تعديل' : 'حدّد ميزانية'}
              </button>
            </div>
            {monthlyBudget > 0 ? (
              <div className="mt-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="tabular-nums font-bold text-[#22302B]">
                    اتصرف {formatMoney(summary.expense, currency)} من {formatMoney(monthlyBudget, currency)}
                  </span>
                  <span className="tabular-nums font-bold text-[#52635D]">
                    {Math.round((summary.expense / monthlyBudget) * 100)}%
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#E9EFEC]">
                  <div
                    className={`h-full rounded-full ${
                      summary.expense > monthlyBudget
                        ? 'bg-[#B83232]'
                        : summary.expense / monthlyBudget >= 0.8
                          ? 'bg-[#C97E10]'
                          : 'bg-[#0D6E52]'
                    }`}
                    style={{ width: `${Math.min(100, (summary.expense / monthlyBudget) * 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[#52635D]">
                  {summary.expense > monthlyBudget
                    ? `عدّيت الميزانية بـ ${formatMoney(summary.expense - monthlyBudget, currency)}.`
                    : `فاضلك ${formatMoney(monthlyBudget - summary.expense, currency)} في ميزانية الشهر.`}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#5D6E68]">
                لسه محددتش سقف لمصاريف الشهر. لو حددته هتتابع هنا أول بأول فاضلك كام.
              </p>
            )}
          </div>

          {/* Category breakdown */}
          <div className="rounded-2xl border border-[#DCE5E0] bg-white p-4">
            <h3 className="mb-3 font-display text-base font-bold text-[#111A17]">
              صرفت فلوسك في إيه؟
            </h3>
            {summary.catBreakdown.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#667771]">
                مفيش مصاريف في الشهر ده لسه.
              </p>
            ) : (
              <div className="space-y-3">
                {summary.catBreakdown.map(({ catId, cat, total, pct }) => {
                  const limit = cat?.monthlyLimit ?? 0;
                  const overLimit = limit > 0 && total > limit;
                  return (
                    <div key={catId} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                            style={{ backgroundColor: cat?.color || '#52635D' }}
                          >
                            <CategoryIcon name={cat?.icon} size={15} />
                          </div>
                          <span className="truncate text-sm font-bold text-[#111A17]">
                            {cat?.name || 'متفرقات'}
                          </span>
                        </div>
                        <div className="text-left shrink-0">
                          <span className="tabular-nums text-sm font-extrabold text-[#111A17]">
                            {formatMoney(total, currency)}
                          </span>
                          <span className="tabular-nums mr-1.5 text-[11px] text-[#5D6E68]">
                            ({pct}%)
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EDF2EF]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, limit > 0 ? (total / limit) * 100 : pct)}%`,
                            backgroundColor: overLimit ? '#B83232' : cat?.color || '#0D6E52',
                          }}
                        />
                      </div>
                      {limit > 0 && (
                        <p className={`text-[11px] font-medium ${overLimit ? 'text-[#B83232]' : 'text-[#5D6E68]'}`}>
                          {overLimit
                            ? `عدّيت حد التصنيف (${formatMoney(limit, currency)})`
                            : `الحد الشهري: ${formatMoney(limit, currency)}`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
