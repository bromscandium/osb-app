import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { eq, inArray } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import { flowOf } from '@/features/accounts/domain/cash-flow';
import type { TransactionValues } from '@/features/transactions/domain/draft';
import { fromMicros, microsFromRaw, toMicros } from '@/lib/money';
import { createTestDb, seedMinimal } from './helpers';

const { db } = createTestDb();

let commits: Promise<unknown> = Promise.resolve();

const inOneCommit = <T>(work: () => Promise<T>): Promise<T> => {
  const turn = commits.then(work);
  commits = turn.catch(() => undefined);
  return turn;
};

void mock.module('@/lib/db/client', () => ({
  db,
  inOneCommit,
  snapshotLedger: () => Promise.resolve(),
}));

const {
  duplicateTransaction,
  flowBetweenQuery,
  replaceSplitTransaction,
  splitIntoGroup,
} = await import('@/lib/db/repositories/transactions');

const { typeId, accountId } = await seedMinimal(db);

await db.insert(schema.currencies).values({ code: 'USD', name: 'Dollar' });

const dollarAccount = crypto.randomUUID();
await db.insert(schema.accounts).values({
  id: dollarAccount,
  name: 'Dollar card',
  typeId,
  currency: 'USD',
});

const connectionId = crypto.randomUUID();
await db
  .insert(schema.connections)
  .values({ id: connectionId, providerId: 'monobank', label: 'Mono' });

const tagId = crypto.randomUUID();
await db.insert(schema.tags).values({ id: tagId, name: 'Trip' });

const itemId = crypto.randomUUID();
await db.insert(schema.items).values({ id: itemId, name: 'Bread' });

const WHEN = '2026-08-01T10:00:00.000Z';

const synced = async (externalId: string): Promise<string> => {
  const id = crypto.randomUUID();

  await db.insert(schema.transactions).values({
    id,
    type: 'expense',
    amount: toMicros(-100),
    accountAmount: toMicros(-100),
    currency: 'UAH',
    occurredAt: WHEN,
    accountId,
    status: 'accepted',
    source: 'provider',
    externalId,
    connectionId,
  });
  await db.insert(schema.transactionTags).values({ transactionId: id, tagId });
  await db
    .insert(schema.transactionItems)
    .values({ id: crypto.randomUUID(), transactionId: id, itemId });

  return id;
};

const values = (): TransactionValues => ({
  type: 'expense',
  amount: toMicros(-100),
  currency: 'UAH',
  occurredAt: WHEN,
  accountId,
  counterAccountId: null,
  categoryId: null,
  note: null,
  counted: true,
  rate: null,
  baseRate: null,
  received: null,
});

const halves = [
  {
    categoryId: null,
    accountId: null,
    amount: microsFromRaw(60_000_000),
    note: '',
    income: false,
  },
  {
    categoryId: null,
    accountId: null,
    amount: microsFromRaw(40_000_000),
    note: '',
    income: false,
  },
];

const rowsOf = (ids: readonly string[]) =>
  db
    .select()
    .from(schema.transactions)
    .where(inArray(schema.transactions.id, [...ids]));

const groupOf = (group: string) =>
  db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.splitGroupId, group));

const tagsOf = async (id: string) =>
  (
    await db
      .select({ tagId: schema.transactionTags.tagId })
      .from(schema.transactionTags)
      .where(eq(schema.transactionTags.transactionId, id))
  ).map((row) => row.tagId);

beforeEach(async () => {
  await db.delete(schema.transactions);
});

describe('cash flow from the ledger', () => {
  it('counts a hryvnia spend from a dollar account in hryvnia, fee included', async () => {
    await db.insert(schema.transactions).values({
      id: crypto.randomUUID(),
      type: 'expense',
      amount: toMicros(-1000),
      currency: 'UAH',
      fxRate: 1,
      accountAmount: toMicros(-24),
      fee: toMicros(1),
      feeCurrency: 'USD',
      feeFxRate: 41,
      occurredAt: WHEN,
      accountId: dollarAccount,
    });

    const rows = await flowBetweenQuery(
      '2026-08-01T00:00:00.000Z',
      '2026-08-02T00:00:00.000Z',
    );
    const flow = flowOf(rows, new Set([typeId]), 'UAH');

    expect(fromMicros(flow.outgoing)).toBe(1041);
  });
});

describe('duplicating a transaction', () => {
  it('copies a synced row as a manual one with its tags and items', async () => {
    const id = await synced('mono-1');

    const copy = await duplicateTransaction(id, 'copy');
    const [row] = await rowsOf([copy]);

    expect(row?.source).toBe('manual');
    expect(row?.externalId).toBeNull();
    expect(row?.connectionId).toBeNull();
    expect(row?.note).toBe('copy');
    expect(await tagsOf(copy)).toEqual([tagId]);

    const items = await db
      .select()
      .from(schema.transactionItems)
      .where(eq(schema.transactionItems.transactionId, copy));
    expect(items.map((link) => link.itemId)).toEqual([itemId]);
  });

  it('copies a split as a new group of every part', async () => {
    const group = await splitIntoGroup(await synced('mono-2'), {
      values: values(),
      itemsLine: null,
      parts: halves,
      table: null,
      baseCurrency: 'UAH',
    });
    const [part] = await groupOf(group);

    const copy = await duplicateTransaction(part?.id ?? '');
    const [copied] = await rowsOf([copy]);
    const fresh = await groupOf(copied?.splitGroupId ?? '');

    expect(copied?.splitGroupId).not.toBe(group);
    expect(fresh).toHaveLength(2);
    expect(fresh.every((row) => row.externalId === null)).toBe(true);
    expect(await groupOf(group)).toHaveLength(2);
  });
});

describe('splitting a synced transaction', () => {
  it('keeps the bank id, the tags and the chosen status', async () => {
    const group = await splitIntoGroup(await synced('mono-3'), {
      values: values(),
      itemsLine: null,
      parts: halves,
      table: null,
      baseCurrency: 'UAH',
      status: 'draft',
    });

    const parts = await groupOf(group);
    const banked = parts.filter((row) => row.externalId === 'mono-3');

    expect(banked).toHaveLength(1);
    expect(banked[0]?.connectionId).toBe(connectionId);
    expect(banked[0]?.source).toBe('provider');
    expect(parts.every((row) => row.status === 'draft')).toBe(true);

    for (const row of parts) expect(await tagsOf(row.id)).toEqual([tagId]);
  });

  it('keeps them again when the split is edited', async () => {
    const group = await splitIntoGroup(await synced('mono-4'), {
      values: values(),
      itemsLine: null,
      parts: halves,
      table: null,
      baseCurrency: 'UAH',
    });

    await replaceSplitTransaction(group, {
      values: values(),
      itemsLine: null,
      parts: halves,
      table: null,
      baseCurrency: 'UAH',
    });

    const parts = await groupOf(group);

    expect(parts.filter((row) => row.externalId === 'mono-4')).toHaveLength(1);
    for (const row of parts) expect(await tagsOf(row.id)).toEqual([tagId]);
  });

  it('stops a later sync writing the same bank row twice', async () => {
    await splitIntoGroup(await synced('mono-5'), {
      values: values(),
      itemsLine: null,
      parts: halves,
      table: null,
      baseCurrency: 'UAH',
    });

    const again = await db
      .insert(schema.transactions)
      .values({
        id: crypto.randomUUID(),
        type: 'expense',
        amount: toMicros(-100),
        currency: 'UAH',
        occurredAt: WHEN,
        accountId,
        source: 'provider',
        externalId: 'mono-5',
        connectionId,
      })
      .onConflictDoNothing()
      .returning({ id: schema.transactions.id });

    expect(again).toHaveLength(0);
  });
});
