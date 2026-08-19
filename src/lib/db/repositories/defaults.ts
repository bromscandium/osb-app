import { eq, sql } from 'drizzle-orm';

import {
  OTHER_CATEGORY_ICON,
  OTHER_CATEGORY_IDS,
} from '@/features/categories/domain/system';
import { spendableType } from '@/features/accounts/domain/spendable';
import { newId } from '@/lib/id';
import { db } from '../client';
import {
  accountTypes,
  accounts,
  categories,
  currencies,
  transactions,
} from '../schema';
import { canonicalType, typeKey } from '@/features/accounts/domain/type-names';
import type { IconName } from '@/components/icons/names';
import type { AccountGroup } from '../schema/account-types';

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
  icon: IconName;
}[] = [
  { name: 'Cash', group: 'asset', icon: 'Banknote' },
  { name: 'Bank', group: 'asset', icon: 'Landmark' },
  { name: 'Savings', group: 'asset', icon: 'PiggyBank' },
  { name: 'Investments', group: 'asset', icon: 'TrendingUp' },
  { name: 'Cryptocurrency', group: 'asset', icon: 'Bitcoin' },
  { name: 'Credit card', group: 'liability', icon: 'CreditCard' },
  { name: 'Loan', group: 'liability', icon: 'HandCoins' },
  { name: 'Other', group: 'asset', icon: 'Shapes' },
];

export const ensureLookupData = async (): Promise<void> => {
  const [currencyCount] = await db
    .select({ total: sql<number>`count(*)` })
    .from(currencies);

  if ((currencyCount?.total ?? 0) === 0) {
    await db.insert(currencies).values(DEFAULT_CURRENCIES);
  }

  const existingTypes = await db
    .select({ name: accountTypes.name })
    .from(accountTypes);

  const known = new Set(existingTypes.map((type) => type.name));
  const missing = DEFAULT_ACCOUNT_TYPES.filter((type) => !known.has(type.name));

  if (missing.length > 0) {
    await db.insert(accountTypes).values(
      missing.map((type, index) => ({
        id: newId(),
        ...type,
        spendable: spendableType(type.name, type.group),
        sortOrder: existingTypes.length + index,
      })),
    );
  }

  await mergeAccountTypes();
  await ensureOtherCategory();
};

const mergeAccountTypes = async (): Promise<void> => {
  const rows = await db
    .select({ id: accountTypes.id, name: accountTypes.name })
    .from(accountTypes)
    .orderBy(accountTypes.sortOrder);

  const kept = new Map<string, string>();

  for (const row of rows) {
    const key = typeKey(row.name) ?? canonicalType(row.name);
    const first = kept.get(key);

    if (first === undefined) {
      kept.set(key, row.id);
      continue;
    }

    await db
      .update(accounts)
      .set({ typeId: first })
      .where(eq(accounts.typeId, row.id));

    await db.delete(accountTypes).where(eq(accountTypes.id, row.id));
  }
};

const LEGACY_OTHER_ID = 'system-other';

const ensureOtherCategory = async (): Promise<void> => {
  const legacy = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, LEGACY_OTHER_ID))
    .limit(1);

  if (legacy.length > 0) {
    const used = await db
      .select({ id: transactions.id })
      .from(transactions)
      .where(eq(transactions.categoryId, LEGACY_OTHER_ID))
      .limit(1);

    if (used.length === 0) {
      await db.delete(categories).where(eq(categories.id, LEGACY_OTHER_ID));
    } else {
      await db
        .update(categories)
        .set({ kind: 'expense' })
        .where(eq(categories.id, LEGACY_OTHER_ID));
    }
  }

  for (const [kind, id] of Object.entries(OTHER_CATEGORY_IDS)) {
    const existing = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);

    if (existing.length > 0) continue;

    await db.insert(categories).values({
      id,
      name: 'Other',
      kind: kind as 'expense' | 'income',
      icon: OTHER_CATEGORY_ICON,
      sortOrder: 9999,
    });
  }
};
