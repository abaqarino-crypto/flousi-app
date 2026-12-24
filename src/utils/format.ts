export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentMonthKey(): string {
  return todayISO().slice(0, 7); // YYYY-MM
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const ARABIC_DAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const name = ARABIC_MONTHS[m - 1] ?? '';
  return `${name} ${y}`;
}

export function formatDateArabic(dateStr: string): string {
  if (!dateStr) return '';
  const today = todayISO();
  if (dateStr === today) return 'النهاردة';

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yISO = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  if (dateStr === yISO) return 'امبارح';

  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dayName = ARABIC_DAYS[dt.getDay()];
  return `${dayName} ${d} ${ARABIC_MONTHS[m - 1]}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-').map(Number);
  return `${d} ${ARABIC_MONTHS[m - 1]}`;
}

export function formatMoney(amount: number, currency = 'ج.م', showSign = false): string {
  const abs = Math.abs(Number.isFinite(amount) ? amount : 0);
  const isWhole = Math.abs(abs - Math.round(abs)) < 0.005;
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  });
  let sign = '';
  if (amount < -0.004) sign = '−';
  else if (showSign && amount > 0.004) sign = '+';
  return `${sign}${formatted} ${currency}`.trim();
}

export function formatNumber(amount: number): string {
  const val = Number.isFinite(amount) ? amount : 0;
  const isWhole = Math.abs(val - Math.round(val)) < 0.005;
  return val.toLocaleString('en-US', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  });
}

export function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 86400000);
}

export function formatDueCountdown(dateStr?: string): { text: string; urgent: boolean; overdue: boolean } | null {
  const days = daysUntil(dateStr);
  if (days === null) return null;
  if (days < 0) {
    const abs = Math.abs(days);
    return {
      text: abs === 1 ? 'متأخر يوم' : abs === 2 ? 'متأخر يومين' : `متأخر ${abs} أيام`,
      urgent: true,
      overdue: true,
    };
  }
  if (days === 0) return { text: 'مستحق النهاردة', urgent: true, overdue: false };
  if (days === 1) return { text: 'بكرة', urgent: true, overdue: false };
  if (days === 2) return { text: 'فاضل يومين', urgent: true, overdue: false };
  if (days <= 10) return { text: `فاضل ${days} أيام`, urgent: days <= 3, overdue: false };
  return { text: `بعد ${days} يوم`, urgent: false, overdue: false };
}

export function parseSafeAmount(raw: string): number {
  // Normalize Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩) and Persian digits + decimal commas
  const normalized = raw
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/,/g, '.')
    .replace(/[^\d.]/g, '');
  const val = parseFloat(normalized);
  return Number.isFinite(val) && val > 0 ? Math.round(val * 100) / 100 : 0;
}

export function parseSignedAmount(raw: string): number {
  const trimmed = raw.trim();
  const isNeg = trimmed.startsWith('-') || trimmed.startsWith('−');
  const val = parseSafeAmount(trimmed);
  return isNeg ? -val : val;
}
