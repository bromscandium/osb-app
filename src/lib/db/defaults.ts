import { sql } from 'drizzle-orm';

import { newId } from '@/lib/id';
import { db } from './client';
import { accounts, accountTypes, currencies } from './schema';
import type { AccountGroup } from './schema/account-types';

export const DEFAULT_CURRENCIES = [
  { code: 'UAH', name: 'Ukrainian hryvnia' },
  { code: 'EUR', name: 'Euro' },
  { code: 'USD', name: 'US dollar' },
  { code: 'GBP', name: 'Pound sterling' },
  { code: 'PLN', name: 'Polish złoty' },
  { code: 'CZK', name: 'Czech koruna' },
];

export const DEFAULT_ACCOUNT_TYPES: {
  name: string;
  group: AccountGroup;
  icon: string;
}[] = [
  { name: 'Cash', group: 'asset', icon: 'Wallet' },
  { name: 'Bank', group: 'asset', icon: 'Landmark' },
  { name: 'Savings', group: 'asset', icon: 'Wallet' },
  { name: 'Investments', group: 'asset', icon: 'Wallet' },
  { name: 'Cryptocurrency', group: 'asset', icon: 'Wallet' },
  { name: 'Credit card', group: 'liability', icon: 'Wallet' },
  { name: 'Loan', group: 'liability', icon: 'Wallet' },
];

/**
 * Without a currency and an account type there is nothing to pick in the
 * account form, which left the app in a state where no account — and therefore
 * no transaction — could be created at all. These are inserted on first run.
 */
export const ensureLookupData = async (): Promise<void> => {
  const [currencyCount] = await db
    .select({ total: sql<number>`count(*)` })
    .from(currencies);

  if ((currencyCount?.total ?? 0) === 0) {
    await db.insert(currencies).values(DEFAULT_CURRENCIES);
  }

  const [typeCount] = await db
    .select({ total: sql<number>`count(*)` })
    .from(accountTypes);

  if ((typeCount?.total ?? 0) === 0) {
    await db.insert(accountTypes).values(
      DEFAULT_ACCOUNT_TYPES.map((type, index) => ({
        id: newId(),
        ...type,
        sortOrder: index,
      })),
    );
  }
};

export const hasAnyAccount = async (): Promise<boolean> => {
  const rows = await db.select({ total: sql<number>`count(*)` }).from(accounts);

  return (rows[0]?.total ?? 0) > 0;
};
