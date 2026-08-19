import { describe, expect, it } from 'bun:test';
import { eq } from 'drizzle-orm';

import {
  accounts,
  attachments,
  categories,
  connections,
  transactions,
} from '@/lib/db/schema';
import { toMicros } from '@/lib/money';
import { createTestDb, seedMinimal } from './helpers';

const expectRejection = async (run: () => PromiseLike<unknown>) => {
  let threw = false;
  try {
    await run();
  } catch {
    threw = true;
  }
  expect(threw).toBe(true);
};

const setup = async () => {
  const { db, sqlite } = createTestDb();
  const { accountId } = await seedMinimal(db);
  return { db, sqlite, accountId };
};

const newTransaction = (accountId: string, overrides = {}) => ({
  type: 'expense' as const,
  amount: toMicros(-85),
  currency: 'UAH',
  occurredAt: '2026-08-03T09:12:44.000Z',
  accountId,
  ...overrides,
});

describe('foreign keys', () => {
  it('reject a transaction on an account that does not exist', async () => {
    const { db } = await setup();

    await expectRejection(() =>
      db.insert(transactions).values(newTransaction('missing-account')),
    );
  });

  it('cascade deletes from an account to its transactions', async () => {
    const { db, accountId } = await setup();

    await db.insert(transactions).values(newTransaction(accountId));
    expect(await db.select().from(transactions)).toHaveLength(1);

    await db.delete(accounts).where(eq(accounts.id, accountId));
    expect(await db.select().from(transactions)).toHaveLength(0);
  });

  it('cascade deletes from a transaction to its attachments', async () => {
    const { db, accountId } = await setup();

    const transactionId = crypto.randomUUID();
    await db
      .insert(transactions)
      .values({ id: transactionId, ...newTransaction(accountId) });
    await db
      .insert(attachments)
      .values({ transactionId, uri: 'file:///receipt.jpg' });

    await db.delete(transactions).where(eq(transactions.id, transactionId));
    expect(await db.select().from(attachments)).toHaveLength(0);
  });

  it('null a transaction category instead of deleting the transaction', async () => {
    const { db, accountId } = await setup();

    const categoryId = crypto.randomUUID();
    await db.insert(categories).values({ id: categoryId, name: 'Coffee' });
    await db
      .insert(transactions)
      .values(newTransaction(accountId, { categoryId }));

    await db.delete(categories).where(eq(categories.id, categoryId));

    const rows = await db.select().from(transactions);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.categoryId).toBeNull();
  });

  it('null a child category parent rather than orphaning the row', async () => {
    const { db } = await setup();

    const parentId = crypto.randomUUID();
    const childId = crypto.randomUUID();
    await db.insert(categories).values({ id: parentId, name: 'Food' });
    await db
      .insert(categories)
      .values({ id: childId, name: 'Coffee', parentId });

    await db.delete(categories).where(eq(categories.id, parentId));

    const rows = await db.select().from(categories);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.parentId).toBeNull();
  });
});

describe('provider sync idempotency', () => {
  it('rejects the same external id twice on one connection', async () => {
    const { db, accountId } = await setup();

    const connectionId = crypto.randomUUID();
    await db
      .insert(connections)
      .values({ id: connectionId, providerId: 'monobank', label: 'Mono' });

    const row = newTransaction(accountId, {
      connectionId,
      externalId: 'tx-1',
      source: 'provider' as const,
    });

    await db.insert(transactions).values(row);
    await expectRejection(() => db.insert(transactions).values(row));
    expect(await db.select().from(transactions)).toHaveLength(1);
  });

  it('allows the same external id on a different connection', async () => {
    const { db, accountId } = await setup();

    const first = crypto.randomUUID();
    const second = crypto.randomUUID();
    await db.insert(connections).values([
      { id: first, providerId: 'monobank', label: 'Mono' },
      { id: second, providerId: 'okx', label: 'OKX' },
    ]);

    await db
      .insert(transactions)
      .values(
        newTransaction(accountId, { connectionId: first, externalId: 'tx-1' }),
      );
    await db
      .insert(transactions)
      .values(
        newTransaction(accountId, { connectionId: second, externalId: 'tx-1' }),
      );

    expect(await db.select().from(transactions)).toHaveLength(2);
  });

  it('does not constrain manual transactions, which have no external id', async () => {
    const { db, accountId } = await setup();

    await db.insert(transactions).values(newTransaction(accountId));
    await db.insert(transactions).values(newTransaction(accountId));

    expect(await db.select().from(transactions)).toHaveLength(2);
  });
});

describe('an account linked to a connection', () => {
  const linked = async () => {
    const { db } = createTestDb();
    const { accountId, typeId } = await seedMinimal(db);

    const connectionId = crypto.randomUUID();
    await db
      .insert(connections)
      .values({ id: connectionId, providerId: 'monobank', label: 'Mono' });

    await db
      .update(accounts)
      .set({ connectionId, externalId: 'acc-1' })
      .where(eq(accounts.id, accountId));

    return { db, accountId, connectionId, typeId };
  };

  it('refuses to point two accounts at one bank account', async () => {
    const { db, connectionId, typeId } = await linked();

    await expectRejection(() =>
      db.insert(accounts).values({
        id: crypto.randomUUID(),
        name: 'Second',
        typeId,
        currency: 'UAH',
        connectionId,
        externalId: 'acc-1',
      }),
    );
  });

  it('keeps the account when the connection goes', async () => {
    const { db, accountId, connectionId } = await linked();

    await db.delete(connections).where(eq(connections.id, connectionId));

    const [row] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.id, accountId));

    expect(row?.name).toBe('Test account');
    expect(row?.connectionId).toBeNull();
  });
});

describe('defaults', () => {
  it('enables a new connection', async () => {
    const { db } = await setup();

    await db
      .insert(connections)
      .values({ providerId: 'monobank', label: 'Mono' });

    const [connection] = await db.select().from(connections);
    expect(connection?.enabled).toBe(true);
  });

  it('stores a signed amount unchanged', async () => {
    const { db, accountId } = await setup();

    await db.insert(transactions).values(newTransaction(accountId));

    const [row] = await db.select().from(transactions);
    expect(row?.amount).toBe(-85_000_000);
  });
});

describe('linking a bank account to one of your own', () => {
  const bank = async () => {
    const { db, accountId } = await setup();

    const connectionId = crypto.randomUUID();
    await db.insert(connections).values({
      id: connectionId,
      providerId: 'monobank',
      label: 'Monobank',
    });

    const second = crypto.randomUUID();
    await db.insert(accounts).values({
      id: second,
      name: 'Another account',
      typeId: (await db.select().from(accounts).limit(1))[0]!.typeId,
      currency: 'UAH',
    });

    return { db, connectionId, first: accountId, second };
  };

  it('lets many accounts stay unlinked at once', async () => {
    const { db } = await bank();

    const rows = await db.select().from(accounts);

    expect(rows.length).toBe(2);
    expect(rows.every((row) => row.externalId === null)).toBe(true);
  });

  it('refuses two accounts holding the same bank account', async () => {
    const { db, connectionId, first, second } = await bank();

    await db
      .update(accounts)
      .set({ connectionId, externalId: 'acc-1' })
      .where(eq(accounts.id, first));

    await expectRejection(() =>
      db
        .update(accounts)
        .set({ connectionId, externalId: 'acc-1' })
        .where(eq(accounts.id, second)),
    );
  });

  it('moves the link when the old holder lets go first', async () => {
    const { db, connectionId, first, second } = await bank();

    await db
      .update(accounts)
      .set({ connectionId, externalId: 'acc-1' })
      .where(eq(accounts.id, first));

    await db
      .update(accounts)
      .set({ connectionId: null, externalId: null })
      .where(eq(accounts.externalId, 'acc-1'));

    await db
      .update(accounts)
      .set({ connectionId, externalId: 'acc-1' })
      .where(eq(accounts.id, second));

    const held = await db
      .select()
      .from(accounts)
      .where(eq(accounts.externalId, 'acc-1'));

    expect(held.length).toBe(1);
    expect(held[0]?.id).toBe(second);
  });
});
