import { describe, expect, it } from 'bun:test';

import * as schema from '@/lib/db/schema';
import {
  ACCOUNT_MOVEMENT,
  COUNTER_MOVEMENT,
  carriedTotal,
  carriedWhere,
} from '@/lib/db/ledger-sql';
import {
  frozenFee,
  frozenMoney,
} from '@/features/transactions/domain/account-amount';
import { accountBalance } from '@/features/accounts/domain/balance';
import { toMicros } from '@/lib/money';
import { createTestDb, seedMinimal } from './helpers';

type TestDb = ReturnType<typeof createTestDb>['db'];

const RATES: Record<string, number> = { 'USD>UAH': 40, 'UAH>USD': 1 / 40 };

const rate = (from: string, to: string): number =>
  from === to ? 1 : (RATES[`${from}>${to}`] ?? 1);

interface Written {
  type: schema.TransactionType;
  amount: number;
  accountId: string;
  accountCurrency: string;
  counterAccountId?: string;
  counterCurrency?: string;
  fee?: number;
  feeCurrency?: string;
}

const write = async (db: TestDb, row: Written) => {
  const amount = toMicros(row.amount);

  await db.insert(schema.transactions).values({
    id: crypto.randomUUID(),
    type: row.type,
    amount,
    currency: row.accountCurrency,
    occurredAt: '2026-08-01T10:00:00.000Z',
    accountId: row.accountId,
    counterAccountId: row.counterAccountId ?? null,
    ...frozenMoney({
      amount,
      currency: row.accountCurrency,
      baseCurrency: 'UAH',
      accountCurrency: row.accountCurrency,
      counterCurrency: row.counterCurrency ?? null,
      rateTo: (to) => rate(row.accountCurrency, to),
    }),
    ...frozenFee({
      fee: row.fee === undefined ? null : toMicros(row.fee),
      feeCurrency: row.feeCurrency ?? null,
      baseCurrency: 'UAH',
      accountCurrency: row.accountCurrency,
      rateTo: rate,
    }),
  });
};

const setup = async () => {
  const { db } = createTestDb();
  const { typeId, accountId } = await seedMinimal(db);
  await db.insert(schema.currencies).values({ code: 'USD', name: 'Dollar' });

  const savings = crypto.randomUUID();
  await db.insert(schema.accounts).values({
    id: savings,
    name: 'Savings',
    typeId,
    currency: 'UAH',
  });

  return { db, accountId, savings };
};

const balances = async (db: TestDb): Promise<Map<string, number>> => {
  const rows = await db
    .select({
      id: schema.accounts.id,
      openingBalance: schema.accounts.openingBalance,
      movement: ACCOUNT_MOVEMENT,
      counterMovement: COUNTER_MOVEMENT,
    })
    .from(schema.accounts);

  return new Map(
    rows.map((row) => [row.id, Number(accountBalance(row)) / 1_000_000]),
  );
};

const carried = async (db: TestDb, accountId: string | null) => {
  const [row] = await db
    .select({ total: carriedTotal('UAH', accountId) })
    .from(schema.transactions)
    .where(carriedWhere('2026-09-01T00:00:00.000Z', accountId));

  return Number(row?.total ?? 0) / 1_000_000;
};

describe('a fee on a transaction', () => {
  it('takes an expense fee from the account on top of the amount', async () => {
    const { db, accountId } = await setup();

    await write(db, {
      type: 'expense',
      amount: -100,
      accountId,
      accountCurrency: 'UAH',
      fee: 2,
    });

    expect((await balances(db)).get(accountId)).toBe(-102);
    expect(await carried(db, null)).toBe(-102);
  });

  it('keeps an income fee out of what the account receives', async () => {
    const { db, accountId } = await setup();

    await write(db, {
      type: 'income',
      amount: 1000,
      accountId,
      accountCurrency: 'UAH',
      fee: 50,
    });

    expect((await balances(db)).get(accountId)).toBe(950);
    expect(await carried(db, accountId)).toBe(950);
  });

  it('charges a transfer fee to the source only', async () => {
    const { db, accountId, savings } = await setup();

    await write(db, {
      type: 'transfer',
      amount: -1000,
      accountId,
      accountCurrency: 'UAH',
      counterAccountId: savings,
      counterCurrency: 'UAH',
      fee: 15,
    });

    const held = await balances(db);

    expect(held.get(accountId)).toBe(-1015);
    expect(held.get(savings)).toBe(1000);
    expect(await carried(db, null)).toBe(-15);
    expect(await carried(db, savings)).toBe(0);
  });

  it('converts a fee in another currency into the account currency', async () => {
    const { db, accountId } = await setup();

    await write(db, {
      type: 'expense',
      amount: -100,
      accountId,
      accountCurrency: 'UAH',
      fee: 1.5,
      feeCurrency: 'USD',
    });

    expect((await balances(db)).get(accountId)).toBe(-160);
    expect(await carried(db, null)).toBe(-160);
  });

  it('leaves a transaction without a fee as it was', async () => {
    const { db, accountId } = await setup();

    await write(db, {
      type: 'expense',
      amount: -100,
      accountId,
      accountCurrency: 'UAH',
    });

    expect((await balances(db)).get(accountId)).toBe(-100);
  });
});
