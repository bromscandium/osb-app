import { describe, expect, it } from 'bun:test';
import { eq } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import {
  ACCOUNT_MOVEMENT,
  COUNTER_MOVEMENT,
  accountMovement,
  counterMovement,
  type LedgerPoint,
} from '@/lib/db/ledger-sql';
import { frozenFee } from '@/features/transactions/domain/account-amount';
import { accountBalance } from '@/features/accounts/domain/balance';
import { toMicros } from '@/lib/money';
import { createTestDb, seedMinimal } from './helpers';

type TestDb = ReturnType<typeof createTestDb>['db'];

interface Written {
  id: string;
  type: schema.TransactionType;
  amount: number;
  accountId: string;
  occurredAt: string;
  createdAt?: string;
  counterAccountId?: string;
  fee?: number;
  status?: schema.TransactionStatus;
}

const write = async (db: TestDb, row: Written): Promise<LedgerPoint> => {
  const amount = toMicros(row.amount);
  const createdAt = row.createdAt ?? row.occurredAt;

  await db.insert(schema.transactions).values({
    id: row.id,
    type: row.type,
    amount,
    currency: 'UAH',
    occurredAt: row.occurredAt,
    createdAt,
    accountId: row.accountId,
    counterAccountId: row.counterAccountId ?? null,
    accountAmount: amount,
    counterAmount:
      row.counterAccountId === undefined ? null : toMicros(-row.amount),
    status: row.status ?? 'accepted',
    ...frozenFee({
      fee: row.fee === undefined ? null : toMicros(row.fee),
      feeCurrency: null,
      baseCurrency: 'UAH',
      accountCurrency: 'UAH',
      rateTo: () => 1,
    }),
  });

  return { id: row.id, occurredAt: row.occurredAt, createdAt };
};

const balanceAt = async (
  db: TestDb,
  accountId: string,
  point: LedgerPoint | null,
): Promise<number> => {
  const [row] = await db
    .select({
      openingBalance: schema.accounts.openingBalance,
      movement: point === null ? ACCOUNT_MOVEMENT : accountMovement(point),
      counterMovement:
        point === null ? COUNTER_MOVEMENT : counterMovement(point),
    })
    .from(schema.accounts)
    .where(eq(schema.accounts.id, accountId));

  if (!row) throw new Error('account');

  return Number(accountBalance(row)) / 1_000_000;
};

const setup = async () => {
  const { db } = createTestDb();
  const { typeId, accountId } = await seedMinimal(db);
  await db
    .update(schema.accounts)
    .set({ openingBalance: toMicros(500) })
    .where(eq(schema.accounts.id, accountId));

  const savings = crypto.randomUUID();
  await db.insert(schema.accounts).values({
    id: savings,
    name: 'Savings',
    typeId,
    currency: 'UAH',
  });

  return { db, accountId, savings };
};

describe('the balance right after a transaction', () => {
  it('equals the account balance when the transaction is the latest', async () => {
    const { db, accountId } = await setup();

    await write(db, {
      id: 'a',
      type: 'income',
      amount: 1000,
      accountId,
      occurredAt: '2026-08-01T10:00:00.000Z',
    });
    const last = await write(db, {
      id: 'b',
      type: 'expense',
      amount: -100,
      accountId,
      occurredAt: '2026-08-02T10:00:00.000Z',
      fee: 5,
    });

    expect(await balanceAt(db, accountId, last)).toBe(1395);
    expect(await balanceAt(db, accountId, null)).toBe(1395);
  });

  it('sums only what came before a transaction in the middle', async () => {
    const { db, accountId, savings } = await setup();

    await write(db, {
      id: 'a',
      type: 'income',
      amount: 1000,
      accountId,
      occurredAt: '2026-08-01T10:00:00.000Z',
    });
    const middle = await write(db, {
      id: 'b',
      type: 'transfer',
      amount: -300,
      accountId,
      counterAccountId: savings,
      occurredAt: '2026-08-02T10:00:00.000Z',
      fee: 10,
    });
    await write(db, {
      id: 'c',
      type: 'expense',
      amount: -50,
      accountId,
      occurredAt: '2026-08-03T10:00:00.000Z',
      fee: 1,
    });
    await write(db, {
      id: 'd',
      type: 'transfer',
      amount: -20,
      accountId: savings,
      counterAccountId: accountId,
      occurredAt: '2026-08-04T10:00:00.000Z',
    });
    await write(db, {
      id: 'e',
      type: 'expense',
      amount: -999,
      accountId,
      occurredAt: '2026-08-01T12:00:00.000Z',
      status: 'draft',
    });

    expect(await balanceAt(db, accountId, middle)).toBe(1190);
    expect(await balanceAt(db, savings, middle)).toBe(300);
    expect(await balanceAt(db, accountId, null)).toBe(1159);
    expect(await balanceAt(db, savings, null)).toBe(280);
  });

  it('breaks a tie in time by when the transactions were written', async () => {
    const { db, accountId } = await setup();
    const at = '2026-08-01T10:00:00.000Z';

    const first = await write(db, {
      id: 'z',
      type: 'expense',
      amount: -10,
      accountId,
      occurredAt: at,
      createdAt: '2026-08-01T10:00:01.000Z',
    });
    const second = await write(db, {
      id: 'a',
      type: 'expense',
      amount: -20,
      accountId,
      occurredAt: at,
      createdAt: '2026-08-01T10:00:02.000Z',
    });
    const third = await write(db, {
      id: 'b',
      type: 'expense',
      amount: -40,
      accountId,
      occurredAt: at,
      createdAt: '2026-08-01T10:00:02.000Z',
    });

    expect(await balanceAt(db, accountId, first)).toBe(490);
    expect(await balanceAt(db, accountId, second)).toBe(470);
    expect(await balanceAt(db, accountId, third)).toBe(430);
  });
});
