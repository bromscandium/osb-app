import { eq, inArray, sql } from 'drizzle-orm';

import { accountTypes, accounts, db } from '@/lib/db';
import type { AccountGroup } from '@/lib/db/schema/account-types';
import type { IconName } from '@/components/icons/names';
import { toMicros } from '@/lib/money';
import { newId } from '@/lib/id';
import {
  ACCOUNT_MOVEMENT,
  COUNTER_MOVEMENT,
  accountMovement,
  counterMovement,
  type LedgerPoint,
} from '@/lib/db/ledger-sql';

export const accountListQuery = () =>
  db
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
      spendable: accounts.spendable,
      typeName: accountTypes.name,
      typeIcon: accountTypes.icon,
      group: accountTypes.group,
      movement: ACCOUNT_MOVEMENT,
      counterMovement: COUNTER_MOVEMENT,
    })
    .from(accounts)
    .leftJoin(accountTypes, eq(accounts.typeId, accountTypes.id))
    .orderBy(sql`${accounts.name} COLLATE NOCASE`);

export const accountTypeListQuery = () =>
  db
    .select({
      id: accountTypes.id,
      name: accountTypes.name,
      group: accountTypes.group,
      icon: accountTypes.icon,
      spendable: accountTypes.spendable,
      sortOrder: accountTypes.sortOrder,
      used: sql<number>`(
      select count(*) from accounts a where a.type_id = account_types.id
    )`,
    })
    .from(accountTypes)
    .orderBy(accountTypes.sortOrder, accountTypes.name);

export interface AccountTypeValues {
  name: string;
  group: AccountGroup;
  icon: IconName | null;
  spendable: boolean;
}

export const createAccountType = async (
  values: AccountTypeValues,
): Promise<string> => {
  const id = newId();

  await db.insert(accountTypes).values({ id, ...values });

  return id;
};

export const updateAccountType = (
  id: string,
  values: AccountTypeValues,
): Promise<unknown> =>
  db.update(accountTypes).set(values).where(eq(accountTypes.id, id));

export const deleteAccountType = async (
  id: string,
  moveTo: string | null,
): Promise<void> => {
  if (moveTo) {
    await db
      .update(accounts)
      .set({ typeId: moveTo })
      .where(eq(accounts.typeId, id));
  }

  await db.delete(accountTypes).where(eq(accountTypes.id, id));
};

export const setAccountSpendable = (
  id: string,
  spendable: boolean,
): Promise<unknown> =>
  db.update(accounts).set({ spendable }).where(eq(accounts.id, id));

export const setTypeSpendable = (
  id: string,
  spendable: boolean,
): Promise<unknown> =>
  db.update(accountTypes).set({ spendable }).where(eq(accountTypes.id, id));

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

export const accountQuery = (id: string) =>
  db.select().from(accounts).where(eq(accounts.id, id)).limit(1);

export const setOpeningBalance = (
  id: string,
  opening: number,
): Promise<unknown> =>
  db
    .update(accounts)
    .set({ openingBalance: toMicros(opening) })
    .where(eq(accounts.id, id));

export const accountFacesQuery = (ids: readonly string[]) =>
  db
    .select({
      id: accounts.id,
      name: accounts.name,
      currency: accounts.currency,
      icon: accounts.icon,
      color: accounts.color,
    })
    .from(accounts)
    .where(inArray(accounts.id, [...ids]));

export const balancesAfterQuery = (
  ids: readonly string[],
  point: LedgerPoint,
) =>
  db
    .select({
      id: accounts.id,
      currency: accounts.currency,
      openingBalance: accounts.openingBalance,
      movement: accountMovement(point),
      counterMovement: counterMovement(point),
    })
    .from(accounts)
    .where(inArray(accounts.id, [...ids]));
