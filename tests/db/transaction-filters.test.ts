import { describe, expect, it } from 'bun:test';
import { eq } from 'drizzle-orm';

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

const listing = (db: ReturnType<typeof createTestDb>['db']) =>
  db
    .select({ id: schema.transactions.id })
    .from(schema.transactions)
    .leftJoin(
      schema.accounts,
      eq(schema.transactions.accountId, schema.accounts.id),
    )
    .leftJoin(
      schema.categories,
      eq(schema.transactions.categoryId, schema.categories.id),
    );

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

describe('searching the list', () => {
  it('finds a transaction by an item it holds', async () => {
    const { db } = createTestDb();
    const { accountId } = await seedMinimal(db);

    await db
      .insert(schema.transactions)
      .values([spent('tx-shop', accountId), spent('tx-rent', accountId)]);

    await db.insert(schema.items).values({ id: 'item-milk', name: 'Milk' });
    await db
      .insert(schema.transactionItems)
      .values({ id: 'line-1', transactionId: 'tx-shop', itemId: 'item-milk' });

    const found = await listing(db).where(
      filterWhere({ ...emptyFilter(), query: 'milk' }),
    );

    expect(found.map((row) => row.id)).toEqual(['tx-shop']);
  });

  it('still reads the note and the account', async () => {
    const { db } = createTestDb();
    const { accountId } = await seedMinimal(db);

    await db
      .insert(schema.transactions)
      .values({ ...spent('tx-note', accountId), note: 'Dentist' });

    const byNote = await listing(db).where(
      filterWhere({ ...emptyFilter(), query: 'dent' }),
    );

    expect(byNote.map((row) => row.id)).toEqual(['tx-note']);
  });

  it('keeps every word, so an unmatched one narrows to nothing', async () => {
    const { db } = createTestDb();
    const { accountId } = await seedMinimal(db);

    await db
      .insert(schema.transactions)
      .values({ ...spent('tx-note', accountId), note: 'Dentist' });

    const found = await listing(db).where(
      filterWhere({ ...emptyFilter(), query: 'dentist bakery' }),
    );

    expect(found).toHaveLength(0);
  });
});
