import { describe, expect, it } from 'bun:test';

import * as schema from '@/lib/db/schema';
import { createTestDb, seedMinimal } from './helpers';

const spend = (
  accountId: string,
  status: 'accepted' | 'draft' | 'cancelled',
) => ({
  id: crypto.randomUUID(),
  type: 'expense' as const,
  amount: -1_000_000,
  accountAmount: -1_000_000,
  currency: 'UAH',
  occurredAt: '2026-08-24T10:00:00.000Z',
  accountId,
  status,
});

const balanceOf = (
  sqlite: ReturnType<typeof createTestDb>['sqlite'],
  accountId: string,
): number => {
  const row = sqlite
    .query(
      `select coalesce(sum(account_amount), 0) as total from transactions
       where account_id = ? and status = 'accepted'`,
    )
    .get(accountId) as { total: number };

  return row.total;
};

describe('a transaction status', () => {
  it('keeps drafts and cancelled rows out of the balance', async () => {
    const { sqlite, db } = createTestDb();
    const { accountId } = await seedMinimal(db);

    await db
      .insert(schema.transactions)
      .values([
        spend(accountId, 'accepted'),
        spend(accountId, 'draft'),
        spend(accountId, 'cancelled'),
      ]);

    expect(balanceOf(sqlite, accountId)).toBe(-1_000_000);
  });

  it('counts a draft as soon as it is accepted', async () => {
    const { sqlite, db } = createTestDb();
    const { accountId } = await seedMinimal(db);
    const row = spend(accountId, 'draft');

    await db.insert(schema.transactions).values(row);
    expect(balanceOf(sqlite, accountId)).toBe(0);

    sqlite.run(`update transactions set status = 'accepted' where id = ?`, [
      row.id,
    ]);
    expect(balanceOf(sqlite, accountId)).toBe(-1_000_000);
  });

  it('still leaves every row visible in the list', async () => {
    const { sqlite, db } = createTestDb();
    const { accountId } = await seedMinimal(db);

    await db
      .insert(schema.transactions)
      .values([spend(accountId, 'accepted'), spend(accountId, 'draft')]);

    const counted = sqlite
      .query('select count(*) as total from transactions')
      .get() as { total: number };

    expect(counted.total).toBe(2);
  });

  it('lands a new row as accepted when nothing says otherwise', async () => {
    const { sqlite, db } = createTestDb();
    const { accountId } = await seedMinimal(db);

    const { status, ...bare } = spend(accountId, 'accepted');
    expect(status).toBe('accepted');

    await db.insert(schema.transactions).values(bare);

    const row = sqlite
      .query('select status from transactions where id = ?')
      .get(bare.id) as { status: string };

    expect(row.status).toBe('accepted');
  });
});

describe('a bank connection', () => {
  it('writes as a draft until told otherwise', async () => {
    const { sqlite, db } = createTestDb();

    const id = crypto.randomUUID();
    await db
      .insert(schema.connections)
      .values({ id, providerId: 'monobank', label: 'Mono' });

    const row = sqlite
      .query('select write_as from connections where id = ?')
      .get(id) as { write_as: string };

    expect(row.write_as).toBe('draft');
  });
});

describe('a correction', () => {
  it('counts towards the balance', async () => {
    const { sqlite, db } = createTestDb();
    const { accountId } = await seedMinimal(db);

    await db.insert(schema.transactions).values({
      id: crypto.randomUUID(),
      type: 'correction',
      amount: 250_000_000,
      accountAmount: 250_000_000,
      currency: 'UAH',
      occurredAt: '2026-08-24T10:00:00.000Z',
      accountId,
    });

    expect(balanceOf(sqlite, accountId)).toBe(250_000_000);
  });

  it('is neither an expense nor an income', async () => {
    const { sqlite, db } = createTestDb();
    const { accountId } = await seedMinimal(db);

    await db.insert(schema.transactions).values({
      id: crypto.randomUUID(),
      type: 'correction',
      amount: -250_000_000,
      accountAmount: -250_000_000,
      currency: 'UAH',
      occurredAt: '2026-08-24T10:00:00.000Z',
      accountId,
    });

    const spent = sqlite
      .query(
        `select count(*) as total from transactions
         where type in ('expense', 'income')`,
      )
      .get() as { total: number };

    expect(spent.total).toBe(0);
  });
});

describe('a held operation', () => {
  it('is kept out of the balance until it settles', async () => {
    const { sqlite, db } = createTestDb();
    const { accountId } = await seedMinimal(db);
    const id = crypto.randomUUID();

    await db.insert(schema.transactions).values({
      id,
      type: 'expense',
      amount: -250_000_000,
      accountAmount: -250_000_000,
      currency: 'UAH',
      occurredAt: '2026-08-24T10:00:00.000Z',
      accountId,
      status: 'draft',
      pending: true,
    });

    expect(balanceOf(sqlite, accountId)).toBe(0);

    sqlite.run(
      `update transactions set pending = 0, status = 'accepted',
       amount = -262000000, account_amount = -262000000 where id = ?`,
      [id],
    );

    expect(balanceOf(sqlite, accountId)).toBe(-262_000_000);
  });

  it('is not pending unless the bank said so', async () => {
    const { sqlite, db } = createTestDb();
    const { accountId } = await seedMinimal(db);
    const id = crypto.randomUUID();

    await db.insert(schema.transactions).values({
      id,
      type: 'expense',
      amount: -1_000_000,
      accountAmount: -1_000_000,
      currency: 'UAH',
      occurredAt: '2026-08-24T10:00:00.000Z',
      accountId,
    });

    const row = sqlite
      .query('select pending from transactions where id = ?')
      .get(id) as { pending: number };

    expect(row.pending).toBe(0);
  });
});
