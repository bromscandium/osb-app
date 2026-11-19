import { like } from 'drizzle-orm';

import { accounts, categories, db } from '@/lib/db';

export const PHONE_ICON_PREFIX = 'app:';

export const usedPhoneIconFiles = async (): Promise<Set<string>> => {
  const [onAccounts, onCategories] = await Promise.all([
    db
      .select({ icon: accounts.icon })
      .from(accounts)
      .where(like(accounts.icon, `${PHONE_ICON_PREFIX}%`)),
    db
      .select({ icon: categories.icon })
      .from(categories)
      .where(like(categories.icon, `${PHONE_ICON_PREFIX}%`)),
  ]);

  return new Set(
    [...onAccounts, ...onCategories].map(
      (row) => `${(row.icon ?? '').slice(PHONE_ICON_PREFIX.length)}.png`,
    ),
  );
};
