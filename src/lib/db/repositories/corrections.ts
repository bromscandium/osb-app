import { and, eq, sql } from 'drizzle-orm';

import { accounts, db, transactions } from '@/lib/db';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { toMicros } from '@/lib/money';
import type { RateTable } from '@/features/rates/domain/api';
import { heldAmounts } from './transactions';

export interface CorrectionValues {
  accountId: string;
  currency: string;
  delta: number;
}

export const balanceWithout = async (
  accountId: string,
  ignoring: string | null,
): Promise<number> => {
  const [row] = await db
    .select({
      opening: accounts.openingBalance,
      movement: sql<number>`coalesce((
      select sum(t.account_amount) from transactions t
      where t.account_id = ${accounts.id} and t.status = 'accepted'
        and (${ignoring} is null or t.id <> ${ignoring})
    ), 0)`,
      counterMovement: sql<number>`coalesce((
      select sum(t.counter_amount) from transactions t
      where t.counter_account_id = ${accounts.id} and t.status = 'accepted'
        and (${ignoring} is null or t.id <> ${ignoring})
    ), 0)`,
    })
    .from(accounts)
    .where(eq(accounts.id, accountId))
    .limit(1);

  if (!row) return 0;

  return row.opening + row.movement + row.counterMovement;
};

export const writeCorrection = async (
  values: CorrectionValues,
  table: RateTable | null,
  baseCurrency: string,
): Promise<string> => {
  const id = newId();

  const shape = {
    type: 'correction' as const,
    amount: toMicros(values.delta),
    currency: values.currency,
    occurredAt: nowIso(),
    accountId: values.accountId,
    counterAccountId: null,
    categoryId: null,
    note: null,
    rate: null,
    baseRate: null,
    received: null,
  };

  await db.insert(transactions).values({
    id,
    ...shape,
    ...(await heldAmounts(shape, table, baseCurrency)),
    source: 'manual',
    status: 'accepted',
  });

  return id;
};

export const updateCorrection = async (
  id: string,
  values: CorrectionValues,
  table: RateTable | null,
  baseCurrency: string,
): Promise<void> => {
  const shape = {
    type: 'correction' as const,
    amount: toMicros(values.delta),
    currency: values.currency,
    occurredAt: nowIso(),
    accountId: values.accountId,
    counterAccountId: null,
    categoryId: null,
    note: null,
    rate: null,
    baseRate: null,
    received: null,
  };

  await db
    .update(transactions)
    .set({
      amount: shape.amount,
      currency: shape.currency,
      accountId: shape.accountId,
      ...(await heldAmounts(shape, table, baseCurrency)),
    })
    .where(and(eq(transactions.id, id), eq(transactions.type, 'correction')));
};
