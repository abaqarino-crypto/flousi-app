import { AppData, Category, Shortcut, Wallet } from '../types';

export const DEFAULT_WALLETS: Wallet[] = [
  {
    id: 'w_cash',
    name: 'كاش جيبك',
    kind: 'cash',
    balance: 0,
    color: '#0D6E52',
    isCash: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'w_vodafone',
    name: 'فودافون كاش',
    kind: 'ewallet',
    balance: 0,
    color: '#B83232',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'w_instapay',
    name: 'إنستا باي',
    kind: 'ewallet',
    balance: 0,
    color: '#4F46A5',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'w_bank',
    name: 'الحساب البنكي',
    kind: 'bank',
    balance: 0,
    color: '#1E5B7A',
    createdAt: new Date().toISOString(),
  },
];

export const DEFAULT_CATEGORIES: Category[] = [
  // Expense categories
  { id: 'c_food', name: 'أكل وشرب', kind: 'expense', icon: 'utensils', color: '#C2591A' },
  { id: 'c_transport', name: 'مواصلات', kind: 'expense', icon: 'car', color: '#1E5B7A' },
  { id: 'c_home', name: 'بيت وفواتير', kind: 'expense', icon: 'home', color: '#0D6E52' },
  { id: 'c_phone', name: 'موبايل ونت', kind: 'expense', icon: 'smartphone', color: '#4F46A5' },
  { id: 'c_coffee', name: 'قهوة وخروجات', kind: 'expense', icon: 'coffee', color: '#8A4F2B' },
  { id: 'c_health', name: 'صحة وعلاج', kind: 'expense', icon: 'heart', color: '#B83232' },
  { id: 'c_shopping', name: 'لبس ومشتريات', kind: 'expense', icon: 'shopping-bag', color: '#7A3E7A' },
  { id: 'c_other_exp', name: 'متفرقات', kind: 'expense', icon: 'layers', color: '#52635D' },
  // Income categories
  { id: 'c_salary', name: 'مرتب', kind: 'income', icon: 'briefcase', color: '#0D6E52' },
  { id: 'c_freelance', name: 'شغل جانبي', kind: 'income', icon: 'laptop', color: '#1E5B7A' },
  { id: 'c_gift', name: 'هدية أو دعم', kind: 'income', icon: 'gift', color: '#B4690E' },
  { id: 'c_other_inc', name: 'دخل تاني', kind: 'income', icon: 'plus-circle', color: '#52635D' },
];

export const DEFAULT_SHORTCUTS: Shortcut[] = [
  { id: 's_coffee', label: 'قهوة', type: 'expense', amount: 35, categoryId: 'c_coffee', walletId: 'w_cash', note: 'قهوة' },
  { id: 's_transport', label: 'مواصلات', type: 'expense', amount: 20, categoryId: 'c_transport', walletId: 'w_cash', note: 'مواصلات' },
  { id: 's_food', label: 'فطار / غدا', type: 'expense', amount: 80, categoryId: 'c_food', walletId: 'w_cash', note: 'أكل' },
  { id: 's_charge', label: 'شحن رصيد', type: 'expense', amount: 50, categoryId: 'c_phone', walletId: 'w_vodafone', note: 'شحن موبايل' },
];

export const WALLET_COLORS = [
  '#0D6E52',
  '#1E5B7A',
  '#B83232',
  '#4F46A5',
  '#B4690E',
  '#7A3E7A',
  '#3A4F48',
  '#0F766E',
];

export const CATEGORY_ICONS = [
  'utensils',
  'car',
  'home',
  'smartphone',
  'coffee',
  'heart',
  'shopping-bag',
  'layers',
  'briefcase',
  'laptop',
  'gift',
  'zap',
  'book',
  'wrench',
  'tag',
  'plus-circle',
];

export function createInitialData(): AppData {
  return {
    version: 1,
    wallets: DEFAULT_WALLETS,
    transactions: [],
    categories: DEFAULT_CATEGORIES,
    deferred: [],
    debts: [],
    shortcuts: DEFAULT_SHORTCUTS,
    settings: {
      currency: 'ج.م',
      monthlyBudget: 0,
      reminderDays: 3,
    },
  };
}
