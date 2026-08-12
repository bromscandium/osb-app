import type { IconName } from '@/components/icons/names';
import type { AccountGroup } from '@/lib/db/schema/account-types';

const BY_NAME: [RegExp, IconName][] = [
  [/cash|готів|hotov|bargeld/i, 'Banknote'],
  [/credit|кредитн|card|карт/i, 'CreditCard'],
  [/loan|debt|борг|позик/i, 'HandCoins'],
  [/saving|заощад|депозит|deposit/i, 'PiggyBank'],
  [/invest|інвест|broker/i, 'TrendingUp'],
  [/crypto|крипт|bitcoin/i, 'Bitcoin'],
  [/vault|safe|сейф/i, 'Vault'],
  [/bank|банк/i, 'Landmark'],
];

const BY_GROUP: Record<AccountGroup, IconName> = {
  asset: 'Wallet',
  liability: 'CreditCard',
  unaccounted: 'Shapes',
};

export const accountTypeIcon = (
  name: string | null,
  group: AccountGroup | null,
): IconName => {
  const match = BY_NAME.find(([pattern]) => pattern.test(name ?? ''));
  if (match) return match[1];

  return BY_GROUP[group ?? 'unaccounted'];
};
