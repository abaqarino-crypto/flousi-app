export type WalletKind = 'cash' | 'ewallet' | 'bank' | 'card' | 'other';

export interface Wallet {
  id: string;
  name: string;
  kind: WalletKind;
  balance: number;
  color: string;
  isCash?: boolean;
  createdAt: string;
}

export type TransactionType = 'expense' | 'income' | 'transfer';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  walletId: string;
  toWalletId?: string;
  categoryId?: string;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: string;
}

export type CategoryKind = 'expense' | 'income';

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
  monthlyLimit?: number;
}

export interface DeferredExpense {
  id: string;
  amount?: number;
  walletId?: string;
  categoryId?: string;
  note: string;
  createdAt: string;
}

export type DebtDirection = 'receivable' | 'payable'; // ليا بره / عليا

export interface DebtSettlement {
  id: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
  walletId?: string;
  transactionId?: string;
}

export interface DebtItem {
  id: string;
  direction: DebtDirection;
  person: string;
  amount: number;
  dueDate?: string; // YYYY-MM-DD
  note?: string;
  settlements: DebtSettlement[];
  createdAt: string;
}

export interface Shortcut {
  id: string;
  label: string;
  type: Exclude<TransactionType, 'transfer'>;
  amount?: number;
  categoryId?: string;
  walletId?: string;
  note?: string;
}

export interface AppSettings {
  currency: string;
  monthlyBudget: number;
  reminderDays: number;
  cashPromptDone?: boolean;
}

export interface AppData {
  version: number;
  wallets: Wallet[];
  transactions: Transaction[];
  categories: Category[];
  deferred: DeferredExpense[];
  debts: DebtItem[];
  shortcuts: Shortcut[];
  settings: AppSettings;
}

export type TabId = 'home' | 'history' | 'wallets' | 'debts' | 'settings';
