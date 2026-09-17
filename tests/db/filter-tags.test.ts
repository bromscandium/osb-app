import { describe, expect, it } from 'bun:test';

import * as schema from '@/lib/db/schema';
import { emptyFilter } from '@/features/transactions/domain/filter';
import { filterWhere } from '@/features/transactions/domain/where';
import { createTestDb, seedMinimal } from './helpers';

const spent = (id: string, accountId: string) => ({
  id,
  type: 'expense' as const,
  amount: -1_000_000,
  currency: 'UAH',
  occurredAt: '2026-01-01T10:00:00.000Z',
  accountId,
});

describe('filtering a list by tag', () => {
  it('keeps only the transactions carrying one of them', async () => {
    const { db } = createTestDb();
    const { accountId } = await seedMinimal(db);

    await db
      .insert(schema.transactions)
      .values([spent('tx-lunch', accountId), spent('tx-rent', accountId)]);

    await db.insert(schema.tags).values([
      { id: 'tag-food', name: 'Food' },
      { id: 'tag-home', name: 'Home' },
    ]);

    await db.insert(schema.transactionTags).values([
      { transactionId: 'tx-lunch', tagId: 'tag-food' },
      { transactionId: 'tx-rent', tagId: 'tag-home' },
    ]);

    const found = await db
      .select({ id: schema.transactions.id })
      .from(schema.transactions)
      .where(filterWhere({ ...emptyFilter(), tagIds: ['tag-food'] }));

    expect(found.map((row) => row.id)).toEqual(['tx-lunch']);
  });

  it('holds every transaction when no tag is chosen', async () => {
    const { db } = createTestDb();
    const { accountId } = await seedMinimal(db);

    await db
      .insert(schema.transactions)
      .values([spent('tx-lunch', accountId), spent('tx-rent', accountId)]);

    const found = await db
      .select({ id: schema.transactions.id })
      .from(schema.transactions)
      .where(filterWhere(emptyFilter()));

    expect(found).toHaveLength(2);
  });
});
