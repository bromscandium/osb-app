import type { TranslationKey } from '@/lib/i18n/keys';

export const OWN_TYPES = [
  { name: 'Cash', group: 'asset', icon: 'Wallet' },
  { name: 'Bank', group: 'asset', icon: 'Landmark' },
  { name: 'Savings', group: 'asset', icon: 'PiggyBank' },
  { name: 'Card', group: 'liability', icon: 'CreditCard' },
  { name: 'Loans', group: 'liability', icon: 'HandCoins' },
  { name: 'Investments', group: 'asset', icon: 'TrendingUp' },
  { name: 'Cryptocurrency', group: 'asset', icon: 'Bitcoin' },
] as const;

const KEYS: Record<string, TranslationKey> = {
  cash: 'accounts.types.cash',
  bank: 'accounts.types.bank',
  savings: 'accounts.types.savings',
  card: 'accounts.types.card',
  'credit card': 'accounts.types.card',
  loans: 'accounts.types.loans',
  loan: 'accounts.types.loans',
  investments: 'accounts.types.investments',
  investment: 'accounts.types.investments',
  cryptocurrency: 'accounts.types.crypto',
  crypto: 'accounts.types.crypto',
};

export const typeKey = (name: string): TranslationKey | null =>
  KEYS[name.trim().toLowerCase()] ?? null;

export const typeLabel = (
  name: string,
  translate: (key: TranslationKey) => string,
): string => {
  const key = typeKey(name);

  return key ? translate(key) : name;
};
