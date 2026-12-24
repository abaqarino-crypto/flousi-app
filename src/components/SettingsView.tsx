import { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { CATEGORY_ICONS, WALLET_COLORS } from '../data/defaults';
import { validateBackupPayload } from '../hooks/useAppData';
import { AppData, AppSettings, Category, Shortcut, Wallet } from '../types';
import { formatMoney, parseSafeAmount, todayISO } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';
import { PWAInstallPanel } from './PWABanners';

interface SettingsViewProps {
  data: AppData;
  wallets: Wallet[];
  categories: Category[];
  shortcuts: Shortcut[];
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddCategory: (cat: Omit<Category, 'id'>) => void;
  onUpdateCategory: (id: string, patch: Partial<Omit<Category, 'id'>>) => void;
  onDeleteCategory: (id: string) => void;
  onAddShortcut: (sc: Omit<Shortcut, 'id'>) => void;
  onDeleteShortcut: (id: string) => void;
  onRestoreBackup: (nextData: AppData) => void;
  onResetAll: () => void;
  onToast: (msg: string) => void;
}

export function SettingsView({
  data,
  wallets,
  categories,
  shortcuts,
  settings,
  onUpdateSettings,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onAddShortcut,
  onDeleteShortcut,
  onRestoreBackup,
  onResetAll,
  onToast,
}: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [budgetStr, setBudgetStr] = useState(
    settings.monthlyBudget > 0 ? String(settings.monthlyBudget) : ''
  );
  const [currencyStr, setCurrencyStr] = useState(settings.currency);
  const [reminderStr, setReminderStr] = useState(String(settings.reminderDays));

  // New Category
  const [catName, setCatName] = useState('');
  const [catKind, setCatKind] = useState<'expense' | 'income'>('expense');
  const [catIcon, setCatIcon] = useState(CATEGORY_ICONS[0]);
  const [catLimitStr, setCatLimitStr] = useState('');

  // New Shortcut
  const [scLabel, setScLabel] = useState('');
  const [scType, setScType] = useState<'expense' | 'income'>('expense');
  const [scAmountStr, setScAmountStr] = useState('');
  const [scWalletId, setScWalletId] = useState(wallets[0]?.id ?? '');
  const [scCatId, setScCatId] = useState(categories.find((c) => c.kind === 'expense')?.id ?? '');

  // Import preview & reset confirm
  const [pendingBackup, setPendingBackup] = useState<AppData | null>(null);
  const [importError, setImportError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSavePrefs = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      monthlyBudget: parseSafeAmount(budgetStr),
      currency: currencyStr.trim() || 'ج.م',
      reminderDays: Math.max(0, Math.min(30, parseInt(reminderStr, 10) || 3)),
    });
    onToast('اتحفظت إعداداتك تمام.');
  };

  const handleAddCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const limitVal = parseSafeAmount(catLimitStr);
    onAddCategory({
      name: catName.trim(),
      kind: catKind,
      icon: catIcon,
      color: WALLET_COLORS[categories.length % WALLET_COLORS.length],
      monthlyLimit: catKind === 'expense' && limitVal > 0 ? limitVal : undefined,
    });
    setCatName('');
    setCatLimitStr('');
    onToast('اتضاف التصنيف.');
  };

  const handleAddShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scLabel.trim()) return;
    const amt = parseSafeAmount(scAmountStr);
    onAddShortcut({
      label: scLabel.trim(),
      type: scType,
      amount: amt > 0 ? amt : undefined,
      walletId: scWalletId || undefined,
      categoryId: scCatId || undefined,
      note: scLabel.trim(),
    });
    setScLabel('');
    setScAmountStr('');
    onToast('اتضاف الاختصار للرئيسية.');
  };

  const handleExportJSON = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `feloosy-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('اتنزّلت النسخة الاحتياطية على جهازك.');
  };

  const handleExportCSV = () => {
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const header = ['التاريخ', 'النوع', 'المبلغ', 'المحفظة', 'إلى محفظة', 'التصنيف', 'الملحوظة'];
    const rows = data.transactions.map((t) => {
      const typeLabel = t.type === 'expense' ? 'مصروف' : t.type === 'income' ? 'دخل' : 'تحويل';
      const wName = wallets.find((w) => w.id === t.walletId)?.name ?? '';
      const toWName = wallets.find((w) => w.id === t.toWalletId)?.name ?? '';
      const cName = categories.find((c) => c.id === t.categoryId)?.name ?? '';
      return [t.date, typeLabel, String(t.amount), wName, toWName, cName, t.note].map(esc).join(',');
    });
    const csv = '\uFEFF' + [header.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `feloosy-transactions-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('اتنزّل ملف السجل CSV.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const res = validateBackupPayload(text);
      if (res.valid) {
        setPendingBackup(res.data);
      } else {
        setImportError(res.error);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* PWA Install & Offline info */}
      <section className="space-y-2.5">
        <h2 className="font-display text-base font-bold text-[#111A17]">التطبيق على الموبايل</h2>
        <PWAInstallPanel />
        <div className="rounded-2xl border border-[#E5D3A1] bg-[#FDF8EC] p-4 text-xs leading-relaxed text-[#6E4706]">
          <p className="font-bold">لو بتستخدم التطبيق من Google AI Studio — أنهي زرار ينفع للتثبيت؟</p>
          <ul className="mt-1.5 list-disc space-y-1 pr-4">
            <li>
              <strong>Publish / Deploy:</strong> ده الاختيار الصح عشان تثبّته على أندرويد أو آيفون، لأنه بيطلعلك رابط دائم HTTPS تفتحه من Chrome أو Safari وتعمل «تثبيت التطبيق».
            </li>
            <li>
              <strong>Share:</strong> للمعاينة أو إنك تبعت رابط تجربة، ومش دايمًا بيكون مناسب كنسخة تثبيت دائمة.
            </li>
            <li>
              <strong>Download code:</strong> بينزّلك ملفات الكود المصدري للمطورين لو هتستضيفه بنفسك، ومش بيتثبت مباشرة على الفون كـ APK.
            </li>
          </ul>
        </div>
      </section>

      {/* Budget & Preferences */}
      <section className="rounded-2xl border border-[#DCE5E0] bg-white p-4">
        <h2 className="font-display text-base font-bold text-[#111A17]">الميزانية والتنبيهات</h2>
        <form onSubmit={handleSavePrefs} className="mt-3 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#52635D]">
                الميزانية الشهرية (0 = بدون سقف)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={budgetStr}
                onChange={(e) => setBudgetStr(e.target.value)}
                placeholder="مثلاً: 8000"
                className="tabular-nums min-h-[46px] w-full rounded-xl border border-[#D4DDD9] px-3 text-sm font-bold text-[#111A17]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#52635D]">
                تنبيه قبل موعد الاستحقاق (أيام)
              </label>
              <input
                type="number"
                min={0}
                max={30}
                value={reminderStr}
                onChange={(e) => setReminderStr(e.target.value)}
                className="tabular-nums min-h-[46px] w-full rounded-xl border border-[#D4DDD9] px-3 text-sm font-bold text-[#111A17]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#52635D]">العملة</label>
              <input
                type="text"
                value={currencyStr}
                onChange={(e) => setCurrencyStr(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-[#D4DDD9] px-3 text-sm font-bold text-[#111A17]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-[#0D6E52] px-4 text-sm font-bold text-white hover:bg-[#0A5842] sm:w-auto sm:px-8"
          >
            حفظ الإعدادات
          </button>
        </form>
      </section>

      {/* Backup & Restore */}
      <section className="rounded-2xl border border-[#DCE5E0] bg-white p-4 space-y-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#111A17]">
            النسخ الاحتياطي والبيانات المحلية
          </h2>
          <p className="mt-0.5 text-xs text-[#5D6E68]">
            كل بياناتك محفوظة على جهازك بس من غير تسجيل دخول ولا سيرفر خارجي. نزّل نسخة احتياطية من وقت للتاني عشان تطمن.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={handleExportJSON}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D6E52] px-4 text-sm font-bold text-white hover:bg-[#0A5842]"
          >
            <Download size={17} />
            <span>تصدير نسخة احتياطية</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#CFD8D4] bg-white px-4 text-sm font-bold text-[#111A17] hover:bg-[#F5F8F6]"
          >
            <Upload size={17} />
            <span>استيراد نسخة</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#CFD8D4] bg-white px-4 text-sm font-bold text-[#1E5B7A] hover:bg-[#F2F6F8]"
          >
            <FileSpreadsheet size={17} />
            <span>تصدير CSV (إكسل)</span>
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />

        {importError && (
          <p className="rounded-xl bg-[#FDF2F2] px-3 py-2 text-xs font-semibold text-[#B83232]">
            {importError}
          </p>
        )}

        {pendingBackup && (
          <div className="rounded-2xl border border-[#0D6E52]/30 bg-[#F2F9F6] p-3.5 text-xs space-y-2">
            <p className="font-bold text-[#0D6E52]">تمت قراءة النسخة الاحتياطية بنجاح:</p>
            <p className="text-[#22302B]">
              {pendingBackup.wallets.length} محافظ · {pendingBackup.transactions.length} عملية ·{' '}
              {pendingBackup.debts.length} بند ليا/عليا · {pendingBackup.deferred.length} مصروف مؤجل
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onRestoreBackup(pendingBackup);
                  setPendingBackup(null);
                  onToast('اترجعت بياناتك من النسخة الاحتياطية.');
                }}
                className="min-h-[40px] rounded-xl bg-[#0D6E52] px-4 font-bold text-white"
              >
                استبدال البيانات الحالية
              </button>
              <button
                type="button"
                onClick={() => setPendingBackup(null)}
                className="min-h-[40px] rounded-xl px-3 font-semibold text-[#44544E]"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Shortcuts Manager */}
      <section className="rounded-2xl border border-[#DCE5E0] bg-white p-4 space-y-3">
        <h2 className="font-display text-base font-bold text-[#111A17]">اختصارات المصاريف المتكررة</h2>
        <div className="flex flex-wrap gap-2">
          {shortcuts.map((sc) => (
            <div
              key={sc.id}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-[#DCE5E0] bg-[#F8FAF9] pr-3 pl-1 text-xs font-bold text-[#111A17]"
            >
              <span>{sc.label}</span>
              {sc.amount ? (
                <span className="tabular-nums text-[#52635D]">
                  {formatMoney(sc.amount, settings.currency)}
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => onDeleteShortcut(sc.id)}
                aria-label={`حذف ${sc.label}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B83232] hover:bg-[#FDF2F2]"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddShortcut} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <input
            type="text"
            value={scLabel}
            onChange={(e) => setScLabel(e.target.value)}
            placeholder="الاسم (مثلاً: بنزين)"
            className="col-span-2 min-h-[44px] rounded-xl border border-[#D4DDD9] px-3 text-xs sm:col-span-1"
          />
          <input
            type="text"
            inputMode="decimal"
            value={scAmountStr}
            onChange={(e) => setScAmountStr(e.target.value)}
            placeholder="المبلغ"
            className="tabular-nums min-h-[44px] rounded-xl border border-[#D4DDD9] px-3 text-xs"
          />
          <select
            value={scType}
            onChange={(e) => setScType(e.target.value as 'expense' | 'income')}
            className="min-h-[44px] rounded-xl border border-[#D4DDD9] bg-white px-2 text-xs font-semibold"
          >
            <option value="expense">مصروف</option>
            <option value="income">دخل</option>
          </select>
          <select
            value={scWalletId}
            onChange={(e) => setScWalletId(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#D4DDD9] bg-white px-2 text-xs font-semibold"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="col-span-2 flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-[#111A17] px-3 text-xs font-bold text-white sm:col-span-1"
          >
            <Plus size={15} />
            <span>إضافة</span>
          </button>
          <select
            value={scCatId}
            onChange={(e) => setScCatId(e.target.value)}
            aria-label="تصنيف الاختصار"
            className="col-span-2 min-h-[42px] rounded-xl border border-[#D4DDD9] bg-white px-2.5 text-xs font-semibold sm:col-span-5"
          >
            {categories
              .filter((c) => c.kind === scType)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  التصنيف: {c.name}
                </option>
              ))}
          </select>
        </form>
      </section>

      {/* Categories & Limits Manager */}
      <section className="rounded-2xl border border-[#DCE5E0] bg-white p-4 space-y-3">
        <h2 className="font-display text-base font-bold text-[#111A17]">
          التصنيفات وحدود الصرف الشهرية
        </h2>

        <div className="divide-y divide-[#EDF2EF]">
          {categories.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: c.color }}
                >
                  <CategoryIcon name={c.icon} size={16} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#111A17]">{c.name}</p>
                  <p className="text-[11px] text-[#5D6E68]">
                    {c.kind === 'expense' ? 'مصروف' : 'دخل'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {c.kind === 'expense' && (
                  <input
                    type="text"
                    inputMode="decimal"
                    defaultValue={c.monthlyLimit ? String(c.monthlyLimit) : ''}
                    onBlur={(e) => {
                      const val = parseSafeAmount(e.target.value);
                      onUpdateCategory(c.id, { monthlyLimit: val > 0 ? val : undefined });
                    }}
                    placeholder="سقف شهري"
                    aria-label={`سقف شهري لـ ${c.name}`}
                    className="tabular-nums min-h-[38px] w-24 rounded-lg border border-[#DCE5E0] px-2 text-xs text-[#111A17]"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onDeleteCategory(c.id)}
                  aria-label={`حذف ${c.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#B83232] hover:bg-[#FDF2F2]"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddCat} className="border-t border-[#EDF2EF] pt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="تصنيف جديد..."
              className="col-span-2 min-h-[44px] rounded-xl border border-[#D4DDD9] px-3 text-xs sm:col-span-1"
            />
            <select
              value={catKind}
              onChange={(e) => setCatKind(e.target.value as 'expense' | 'income')}
              className="min-h-[44px] rounded-xl border border-[#D4DDD9] bg-white px-2 text-xs font-semibold"
            >
              <option value="expense">مصروف</option>
              <option value="income">دخل</option>
            </select>
            <input
              type="text"
              inputMode="decimal"
              value={catLimitStr}
              onChange={(e) => setCatLimitStr(e.target.value)}
              placeholder="سقف اختياري"
              disabled={catKind === 'income'}
              className="tabular-nums min-h-[44px] rounded-xl border border-[#D4DDD9] px-3 text-xs disabled:bg-[#F3F5F4]"
            />
            <button
              type="submit"
              className="col-span-2 flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-[#0D6E52] px-3 text-xs font-bold text-white sm:col-span-1"
            >
              <Plus size={15} />
              <span>إضافة تصنيف</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_ICONS.map((icon) => (
              <button
                key={icon}
                type="button"
                onClick={() => setCatIcon(icon)}
                aria-label={icon}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                  catIcon === icon
                    ? 'border-[#0D6E52] bg-[#0D6E52]/10 text-[#0D6E52]'
                    : 'border-[#E2E8E5] text-[#52635D]'
                }`}
              >
                <CategoryIcon name={icon} size={16} />
              </button>
            ))}
          </div>
        </form>
      </section>

      {/* Danger Zone */}
      <section className="rounded-2xl border border-[#EBC9C9] bg-[#FDF7F7] p-4">
        <h2 className="font-display text-sm font-bold text-[#8E2323]">مسح كل البيانات</h2>
        <p className="mt-1 text-xs text-[#6B3A3A]">
          هيمسح كل المحافظ والعمليات والديون من المتصفح ده ويرجّع التطبيق فاضي. نزّل نسخة احتياطية الأول لو محتاجها.
        </p>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-3 min-h-[44px] rounded-xl border border-[#DCA8A8] bg-white px-4 text-xs font-bold text-[#B83232]"
          >
            مسح البيانات والبدء من جديد
          </button>
        ) : (
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetAll();
                setConfirmReset(false);
                onToast('اتمسحت البيانات ورجع التطبيق فاضي.');
              }}
              className="min-h-[44px] rounded-xl bg-[#B83232] px-4 text-xs font-bold text-white"
            >
              أيوه امسح كل حاجة
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="min-h-[44px] rounded-xl px-3 text-xs font-semibold text-[#44544E]"
            >
              إلغاء
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
