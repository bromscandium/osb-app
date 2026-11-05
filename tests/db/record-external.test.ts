import { describe, expect, it } from 'bun:test';
import { eq } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import { toMicros } from '@/lib/money';
import type { ExternalTx } from '@/lib/providers/types';
import { seedMinimal, mockLedger } from './helpers';

const { db } = mockLedger();

const { createConnection, linkAccount, recordExternal } =
  await import('@/lib/db/repositories/connections');

const { accountId } = await seedMinimal(db);

const connectionId = await createConnection({
  providerId: 'bank',
  institutionId: 'bank-1',
  label: 'Bank',
});
await linkAccount(accountId, connectionId, 'card');

const groceries = crypto.randomUUID();
const salary = crypto.randomUUID();
await db.insert(schema.currencies).values({ code: 'USD', name: 'Dollar' });

await db.insert(schema.categories).values([
  { id: groceries, name: 'Groceries', kind: 'expense' },
  { id: salary, name: 'Groceries', kind: 'income' },
]);

let serial = 0;

const entry = (overrides: Partial<ExternalTx> = {}): ExternalTx => {
  serial += 1;

  return {
    externalId: `ext-${serial}`,
    accountExternalId: 'card',
    amount: toMicros(-100),
    currency: 'UAH',
    occurredAt: `2026-03-0${serial}T10:00:00.000Z`,
    description: '',
    raw: null,
    ...overrides,
  };
};

const record = (
  incoming: readonly ExternalTx[],
  writeAs?: 'draft' | 'accepted',
) =>
  recordExternal(
    { connectionId, table: null, baseCurrency: 'UAH', writeAs },
    incoming,
  );

const rowFor = async (externalId: string) => {
  const [row] = await db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.externalId, externalId));

  if (!row) throw new Error(`no row for ${externalId}`);
  return row;
};

const itemNamesFor = async (transactionId: string) =>
  db
    .select({ name: schema.items.name })
    .from(schema.transactionItems)
    .innerJoin(
      schema.items,
      eq(schema.items.id, schema.transactionItems.itemId),
    )
    .where(eq(schema.transactionItems.transactionId, transactionId));

describe('recordExternal writing new entries', () => {
  it('writes an expense with its MCC category and merchant item', async () => {
    const shop = entry({ merchant: 'Silpo', mcc: 5411, comment: 'weekly' });

    expect(await record([shop], 'accepted')).toMatchObject({ written: 1 });

    const row = await rowFor(shop.externalId);
    expect(row.type).toBe('expense');
    expect(row.categoryId).toBe(groceries);
    expect(row.note).toBe('weekly');
    expect(row.status).toBe('accepted');
    expect(row.pending).toBe(false);
    expect(row.source).toBe('provider');
    expect(row.connectionId).toBe(connectionId);
    expect(await itemNamesFor(row.id)).toEqual([{ name: 'Silpo' }]);
  });

  it('skips an entry it has already written', async () => {
    const shop = entry({ merchant: 'Novus' });

    await record([shop]);

    expect(await record([shop])).toMatchObject({ written: 0, skipped: 1 });
  });

  it('takes the category the item last carried', async () => {
    const again = entry({ merchant: 'Silpo' });

    await record([again]);

    expect((await rowFor(again.externalId)).categoryId).toBe(groceries);
  });

  it('matches an income MCC to an income category', async () => {
    const refund = entry({ amount: toMicros(40), mcc: 5411 });

    await record([refund]);

    const row = await rowFor(refund.externalId);
    expect(row.type).toBe('income');
    expect(row.categoryId).toBe(salary);
  });

  it('leaves a nameless entry without category or item', async () => {
    const bare = entry({ mcc: 1 });

    await record([bare]);

    const row = await rowFor(bare.externalId);
    expect(row.categoryId).toBeNull();
    expect(row.note).toBeNull();
    expect(await itemNamesFor(row.id)).toEqual([]);
  });

  it('names an entry by its description when there is no merchant', async () => {
    const described = entry({ description: 'Cafe' });

    await record([described]);

    const row = await rowFor(described.externalId);
    expect(await itemNamesFor(row.id)).toEqual([{ name: 'Cafe' }]);
  });

  it('keeps a held entry as a pending draft with its charged rate', async () => {
    const held = entry({
      pending: true,
      currency: 'USD',
      amount: toMicros(-10),
      accountAmount: toMicros(-410),
      fee: toMicros(1),
    });

    await record([held], 'accepted');

    const row = await rowFor(held.externalId);
    expect(row.pending).toBe(true);
    expect(row.status).toBe('draft');
    expect(row.fxRate).toBe(41);
    expect(row.accountAmount).toBe(toMicros(-410));
    expect(row.fee).toBe(toMicros(1));
  });

  it('has no charged rate when either side is zero', async () => {
    const zero = entry({ currency: 'USD', accountAmount: toMicros(0) });

    await record([zero]);

    expect((await rowFor(zero.externalId)).fxRate).toBe(1);
  });

  it('counts an entry for an unlinked account', async () => {
    expect(await record([entry({ accountExternalId: 'other' })])).toEqual({
      written: 0,
      skipped: 0,
      unlinked: 1,
      adopted: 0,
      settled: 0,
    });
  });
});
