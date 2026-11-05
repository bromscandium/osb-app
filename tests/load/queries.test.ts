import { beforeAll, describe, expect, it } from 'bun:test';
import { and, between, desc, eq, inArray } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import {
  ACCOUNT_MOVEMENT,
  COUNTER_MOVEMENT,
  IN_STATISTICS,
  accountMovement,
  carriedTotal,
  carriedWhere,
  counterMovement,
} from '@/lib/db/ledger-sql';
import { emptyFilter } from '@/features/transactions/domain/filter';
import { filterWhere } from '@/features/transactions/domain/where';
import { toMicros } from '@/lib/money';
import { createTestDb, seedMinimal } from '../db/helpers';

const LEDGER = 20_000;
const ACCOUNTS = 6;
const CHUNK = 500;
const BUDGET_MS = 250;
const DAY = 24 * 60 * 60 * 1000;
const EPOCH = Date.parse('2022-01-01T09:00:00.000Z');

const { transactions, accounts, categories } = schema;
const { db } = createTestDb();
const accountIds: string[] = [];

const at = (index: number): string =>
  new Date(EPOCH + index * (DAY / 16)).toISOString();

const elapsed = async (work: () => Promise<unknown>): Promise<number> => {
  const started = performance.now();
  await work();

  return performance.now() - started;
};

beforeAll(async () => {
  const { typeId, accountId } = await seedMinimal(db);
  accountIds.push(accountId);

  for (let index = 1; index < ACCOUNTS; index += 1) {
    const id = `account-${index}`;
    await db
      .insert(accounts)
      .values({ id, name: `Account ${index}`, typeId, currency: 'UAH' });
    accountIds.push(id);
  }

  for (let start = 0; start < LEDGER; start += CHUNK) {
    const rows = Array.from({ length: CHUNK }, (_, offset) => {
      const index = start + offset;
      const amount = toMicros(-((index % 400) + 1));

      return {
        id: `tx-${index}`,
        type: 'expense' as const,
        amount,
        currency: 'UAH',
        occurredAt: at(index),
        createdAt: at(index),
        accountId: accountIds[index % ACCOUNTS] ?? accountId,
        accountAmount: amount,
        status: index % 50 === 0 ? ('draft' as const) : ('accepted' as const),
      };
    });

    await db.insert(transactions).values(rows);
  }
});

const MIDDLE = at(LEDGER / 2);
const MONTH_END = new Date(Date.parse(MIDDLE) + 30 * DAY).toISOString();

describe('a database the size of a real ledger', () => {
  it('holds every seeded row', async () => {
    const all = await db.select({ id: transactions.id }).from(transactions);

    expect(all).toHaveLength(LEDGER);
  });

  it('pages the unfiltered list within budget', async () => {
    const cost = await elapsed(() =>
      db
        .select({ id: transactions.id, accountName: accounts.name })
        .from(transactions)
        .leftJoin(accounts, eq(transactions.accountId, accounts.id))
        .leftJoin(categories, eq(transactions.categoryId, categories.id))
        .where(filterWhere(emptyFilter()))
        .orderBy(desc(transactions.occurredAt))
        .limit(50)
        .offset(5000),
    );

    expect(cost).toBeLessThan(BUDGET_MS);
  });

  it('balances every account within budget', async () => {
    const cost = await elapsed(() =>
      db
        .select({
          id: accounts.id,
          movement: ACCOUNT_MOVEMENT,
          counterMovement: COUNTER_MOVEMENT,
        })
        .from(accounts),
    );

    expect(cost).toBeLessThan(BUDGET_MS);
  });

  it('finds the balance after a transaction within budget', async () => {
    const point = { occurredAt: MIDDLE, createdAt: MIDDLE, id: 'tx-10000' };
    const cost = await elapsed(() =>
      db
        .select({
          id: accounts.id,
          movement: accountMovement(point),
          counterMovement: counterMovement(point),
        })
        .from(accounts)
        .where(inArray(accounts.id, accountIds)),
    );

    expect(cost).toBeLessThan(BUDGET_MS);
  });

  it('reads a month for a report within budget', async () => {
    const cost = await elapsed(() =>
      db
        .select({ id: transactions.id, amount: transactions.amount })
        .from(transactions)
        .where(
          and(
            between(transactions.occurredAt, MIDDLE, MONTH_END),
            IN_STATISTICS,
          ),
        )
        .orderBy(desc(transactions.occurredAt)),
    );

    expect(cost).toBeLessThan(BUDGET_MS);
  });

  it('sums what is carried into a period within budget', async () => {
    const cost = await elapsed(() =>
      db
        .select({ total: carriedTotal('UAH', null) })
        .from(transactions)
        .where(carriedWhere(MONTH_END, null)),
    );

    expect(cost).toBeLessThan(BUDGET_MS);
  });

  it('searches the list by text within budget', async () => {
    const cost = await elapsed(() =>
      db
        .select({ id: transactions.id })
        .from(transactions)
        .leftJoin(accounts, eq(transactions.accountId, accounts.id))
        .leftJoin(categories, eq(transactions.categoryId, categories.id))
        .where(filterWhere({ ...emptyFilter(), query: 'nothing matches' }))
        .orderBy(desc(transactions.occurredAt))
        .limit(50),
    );

    expect(cost).toBeLessThan(BUDGET_MS);
  });
});
