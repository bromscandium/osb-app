import type { TranslationKey } from '@/lib/i18n/keys';

const KEYS: Record<string, TranslationKey> = {
  cash: 'accounts.types.cash',
  bank: 'accounts.types.bank',
  savings: 'accounts.types.savings',
  investments: 'accounts.types.investments',
  investment: 'accounts.types.investments',
  cryptocurrency: 'accounts.types.crypto',
  crypto: 'accounts.types.crypto',
  'credit card': 'accounts.types.card',
  card: 'accounts.types.card',
  loan: 'accounts.types.loans',
  loans: 'accounts.types.loans',
  other: 'accounts.types.other',
};

export const canonicalType = (name: string): string =>
  name.trim().toLowerCase().replace(/\s+/g, ' ');

export const typeKey = (name: string): TranslationKey | null =>
  KEYS[canonicalType(name)] ?? null;

export const sameType = (left: string, right: string): boolean => {
  const one = typeKey(left);
  const two = typeKey(right);

  return one !== null && two !== null
    ? one === two
    : canonicalType(left) === canonicalType(right);
};

export const typeLabel = (
  name: string,
  translate: (key: TranslationKey) => string,
): string => {
  const key = typeKey(name);

  return key ? translate(key) : name;
};
