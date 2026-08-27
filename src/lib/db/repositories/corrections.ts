import { and, desc, eq } from 'drizzle-orm';

import { db, transactions } from '@/lib/db';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { toMicros } from '@/lib/money';
import type { RateTable } from '@/features/rates/domain/api';
import { heldAmounts } from './transactions';

export interface CorrectionValues {
  counted: boolean;
  accountId: string;
  currency: string;
  delta: number;
}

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
    counted: values.counted,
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
    counted: values.counted,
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
      counted: shape.counted,
      ...(await heldAmounts(shape, table, baseCurrency)),
    })
    .where(and(eq(transactions.id, id), eq(transactions.type, 'correction')));
};

export const latestCorrectionQuery = (accountId: string) =>
  db
    .select({
      id: transactions.id,
      accountAmount: transactions.accountAmount,
      counterAmount: transactions.counterAmount,
      counted: transactions.counted,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.accountId, accountId),
        eq(transactions.type, 'correction'),
      ),
    )
    .orderBy(desc(transactions.occurredAt))
    .limit(1);

export const setCorrectionCounted = (
  id: string,
  counted: boolean,
): Promise<unknown> =>
  db
    .update(transactions)
    .set({ counted })
    .where(and(eq(transactions.id, id), eq(transactions.type, 'correction')));
