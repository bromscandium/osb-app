import { eq, sql } from 'drizzle-orm';

import { accountTypes, accounts, db, type AccountGroup } from '@/lib/db';
import { toMicros } from '@/lib/money';
import { newId } from '@/lib/id';

export const accountListQuery = db
  .select({
    id: accounts.id,
    name: accounts.name,
    currency: accounts.currency,
    openingBalance: accounts.openingBalance,
    hidden: accounts.hidden,
    archived: accounts.archived,
    typeId: accounts.typeId,
    icon: accounts.icon,
    color: accounts.color,
    typeName: accountTypes.name,
    typeIcon: accountTypes.icon,
    group: accountTypes.group,
    outgoing: sql<number>`coalesce((
      select sum(t.amount) from transactions t
      where t.account_id = ${accounts.id} and t.currency = ${accounts.currency}
    ), 0)`,
    outgoingInBase: sql<number>`coalesce((
      select sum(t.amount * t.fx_rate) from transactions t
      where t.account_id = ${accounts.id} and t.currency <> ${accounts.currency}
    ), 0)`,
    incoming: sql<number>`coalesce((
      select sum(t.amount) from transactions t
      where t.counter_account_id = ${accounts.id} and t.currency = ${accounts.currency}
    ), 0)`,
    incomingInBase: sql<number>`coalesce((
      select sum(t.amount * t.fx_rate) from transactions t
      where t.counter_account_id = ${accounts.id} and t.currency <> ${accounts.currency}
    ), 0)`,
  })
  .from(accounts)
  .leftJoin(accountTypes, eq(accounts.typeId, accountTypes.id));

export const accountTypeListQuery = db.select().from(accountTypes);

export interface AccountValues {
  name: string;
  typeId: string;
  currency: string;
  openingBalance: number;
  hidden: boolean;
  icon: string | null;
  color: string | null;
}

export const createAccount = async (values: AccountValues): Promise<string> => {
  const id = newId();

  await db.insert(accounts).values({
    id,
    name: values.name.trim(),
    typeId: values.typeId,
    currency: values.currency,
    openingBalance: toMicros(values.openingBalance),
    hidden: values.hidden,
    icon: values.icon,
    color: values.color,
  });

  return id;
};

export const updateAccount = async (
  id: string,
  values: AccountValues,
): Promise<void> => {
  await db
    .update(accounts)
    .set({
      name: values.name.trim(),
      typeId: values.typeId,
      currency: values.currency,
      openingBalance: toMicros(values.openingBalance),
      hidden: values.hidden,
      icon: values.icon,
      color: values.color,
    })
    .where(eq(accounts.id, id));
};

export const archiveAccount = (id: string): Promise<unknown> =>
  db.update(accounts).set({ archived: true }).where(eq(accounts.id, id));

export const restoreAccount = (id: string): Promise<unknown> =>
  db.update(accounts).set({ archived: false }).where(eq(accounts.id, id));

export const deleteAccount = (id: string): Promise<unknown> =>
  db.delete(accounts).where(eq(accounts.id, id));

export const findAccount = async (id: string) => {
  const rows = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, id))
    .limit(1);

  return rows[0] ?? null;
};

export const ensureDefaultAccountTypes = async (): Promise<void> => {
  const existing = await db.select().from(accountTypes).limit(1);
  if (existing.length > 0) return;

  const defaults: { name: string; group: AccountGroup; icon: string }[] = [
    { name: 'Cash', group: 'asset', icon: 'Wallet' },
    { name: 'Bank', group: 'asset', icon: 'Landmark' },
    { name: 'Savings', group: 'asset', icon: 'Wallet' },
    { name: 'Credit card', group: 'liability', icon: 'Wallet' },
    { name: 'Loans', group: 'liability', icon: 'Wallet' },
  ];

  await db
    .insert(accountTypes)
    .values(defaults.map((type, index) => ({ ...type, sortOrder: index })));
};
