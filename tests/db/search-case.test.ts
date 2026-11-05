import { describe, expect, it } from 'bun:test';
import { eq } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import { emptyFilter } from '@/features/transactions/domain/filter';
import { filterWhere } from '@/features/transactions/domain/where';
import { createTestDb, seedMinimal } from './helpers';

const NOTES = {
  'tx-food': 'Продукти АТБ',
  'tx-yogurt': 'ЙОГУРТ',
  'tx-ivano': 'Їжа в Івано-Франківську',
  'tx-coffee': 'Coffee',
};

const seeded = async () => {
  const { db } = createTestDb();
  const { accountId } = await seedMinimal(db);

  await db.insert(schema.transactions).values(
    Object.entries(NOTES).map(([id, note]) => ({
      id,
      type: 'expense' as const,
      amount: -1_000_000,
      currency: 'UAH',
      occurredAt: '2026-01-01T10:00:00.000Z',
      accountId,
      note,
    })),
  );

  return async (query: string) => {
    const rows = await db
      .select({ id: schema.transactions.id })
      .from(schema.transactions)
      .leftJoin(
        schema.accounts,
        eq(schema.transactions.accountId, schema.accounts.id),
      )
      .leftJoin(
        schema.categories,
        eq(schema.transactions.categoryId, schema.categories.id),
      )
      .where(filterWhere({ ...emptyFilter(), query }));

    return rows.map((row) => row.id).sort();
  };
};

describe('searching non-ASCII text', () => {
  it.each([
    ['продукти', ['tx-food']],
    ['Продукти', ['tx-food']],
    ['ПРОДУКТИ', ['tx-food']],
    ['атб', ['tx-food']],
    ['йогурт', ['tx-yogurt']],
    ['й', ['tx-yogurt']],
    ['ї', ['tx-ivano']],
    ['івано', ['tx-ivano']],
    ['COFFEE', ['tx-coffee']],
  ])('finds %p regardless of case', async (query, expected) => {
    const find = await seeded();

    expect(await find(query)).toEqual(expected);
  });

  it('keeps й whole instead of matching a bare и', async () => {
    const find = await seeded();

    expect(await find('иогурт')).toEqual([]);
  });
});
