import { describe, expect, it } from 'bun:test';

import * as schema from '@/lib/db/schema';
import { carriedTotal, carriedWhere } from '@/lib/db/ledger-sql';
import { toMicros } from '@/lib/money';
import { createTestDb, seedMinimal } from './helpers';

const setup = async () => {
  const { db } = createTestDb();
  const { typeId, accountId } = await seedMinimal(db);
  const savings = crypto.randomUUID();
  await db
    .insert(schema.accounts)
    .values({ id: savings, name: 'Savings', typeId, currency: 'UAH' });

  const spend = async (account: string, amount: number) => {
    await db.insert(schema.transactions).values({
      id: crypto.randomUUID(),
      type: 'expense',
      amount: toMicros(-amount),
      currency: 'UAH',
      occurredAt: '2026-08-01T10:00:00.000Z',
      accountId: account,
    });
  };

  const carried = async (account: string | null) => {
    const [row] = await db
      .select({ total: carriedTotal('UAH', account) })
      .from(schema.transactions)
      .where(carriedWhere('2026-09-01T00:00:00.000Z', account));

    return Number(row?.total ?? 0) / 1_000_000;
  };

  return { accountId, savings, spend, carried };
};

describe('the total carried into a period', () => {
  it('counts only the chosen account', async () => {
    const { accountId, savings, spend, carried } = await setup();
    await spend(accountId, 100);
    await spend(savings, 30);

    expect(await carried(accountId)).toBe(-100);
    expect(await carried(savings)).toBe(-30);
    expect(await carried(null)).toBe(-130);
  });
});
