import { describe, expect, it } from 'bun:test';
import { and, between, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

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
import { createTestDb } from './helpers';

const { sqlite, db } = createTestDb();
const { transactions, accounts, categories, accountTypes } = schema;

interface Compiled {
  sql: string;
  params: unknown[];
}

interface PlanRow {
  detail: string;
}

const LEDGER_TABLES =
  /^SCAN (transactions|t|transaction_items|transaction_tags|items|line|item|ti|tt)\b/;

const planOf = (query: { toSQL: () => Compiled }): string[] => {
  const compiled = query.toSQL();
  const bound = compiled.params.map((param) =>
    typeof param === 'boolean' ? Number(param) : param,
  );

  return sqlite
    .query<PlanRow, never[]>(`EXPLAIN QUERY PLAN ${compiled.sql}`)
    .all(...(bound as never[]))
    .map((row) => row.detail);
};

const fullScans = (plan: readonly string[]): string[] =>
  plan.filter(
    (detail) =>
      (LEDGER_TABLES.test(detail) && !detail.includes('INDEX')) ||
      detail.startsWith('USE TEMP B-TREE FOR ORDER BY'),
  );

const ON_ACCOUNT = eq(transactions.accountId, accounts.id);
const ON_CATEGORY = eq(transactions.categoryId, categories.id);
const POINT = {
  occurredAt: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  id: 'tx',
};
const FROM = '2026-01-01T00:00:00.000Z';
const TO = '2026-01-31T23:59:59.999Z';
const counterAccounts = alias(accounts, 'counter_accounts');

const page = (filter = emptyFilter()) =>
  db
    .select({ id: transactions.id, accountName: accounts.name })
    .from(transactions)
    .leftJoin(accounts, ON_ACCOUNT)
    .leftJoin(categories, ON_CATEGORY)
    .where(filterWhere(filter))
    .orderBy(desc(transactions.occurredAt))
    .limit(50);

const INDEXED = {
  'a page of the unfiltered list': page(),
  'a page filtered by account': page({
    ...emptyFilter(),
    accountIds: ['account'],
  }),
  'a page filtered by period': page({
    ...emptyFilter(),
    period: 'custom',
    custom: { from: FROM, to: TO },
  }),
  'a page filtered by status': page({ ...emptyFilter(), statuses: ['draft'] }),
  'the account list with balances': db
    .select({
      id: accounts.id,
      typeName: accountTypes.name,
      movement: ACCOUNT_MOVEMENT,
      counterMovement: COUNTER_MOVEMENT,
    })
    .from(accounts)
    .leftJoin(accountTypes, eq(accounts.typeId, accountTypes.id)),
  'the balance after a transaction': db
    .select({
      id: accounts.id,
      movement: accountMovement(POINT),
      counterMovement: counterMovement(POINT),
    })
    .from(accounts)
    .where(inArray(accounts.id, ['account'])),
  'the latest counted rows': db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.status, 'accepted'))
    .orderBy(desc(transactions.occurredAt))
    .limit(50),
  'the rows of a period': db
    .select({ id: transactions.id, accountName: accounts.name })
    .from(transactions)
    .leftJoin(accounts, ON_ACCOUNT)
    .leftJoin(categories, ON_CATEGORY)
    .where(and(between(transactions.occurredAt, FROM, TO), IN_STATISTICS))
    .orderBy(desc(transactions.occurredAt)),
  'the flow of a period': db
    .select({ type: transactions.type, spendable: counterAccounts.spendable })
    .from(transactions)
    .leftJoin(accounts, ON_ACCOUNT)
    .leftJoin(
      counterAccounts,
      eq(transactions.counterAccountId, counterAccounts.id),
    )
    .where(and(between(transactions.occurredAt, FROM, TO), IN_STATISTICS)),
  'the total carried into a period': db
    .select({ total: carriedTotal('UAH', null) })
    .from(transactions)
    .where(carriedWhere(FROM, null)),
  'the total one account carries into a period': db
    .select({ total: carriedTotal('UAH', 'account') })
    .from(transactions)
    .where(carriedWhere(FROM, 'account')),
  'the drafts since a moment': db
    .select({ id: transactions.id })
    .from(transactions)
    .where(
      and(eq(transactions.status, 'draft'), gte(transactions.occurredAt, FROM)),
    )
    .orderBy(desc(transactions.occurredAt))
    .limit(200),
  'the draft count': db
    .select({ total: sql<number>`count(*)` })
    .from(transactions)
    .where(eq(transactions.status, 'draft')),
  'the synced rows since a moment': db
    .select({ id: transactions.id })
    .from(transactions)
    .where(
      and(
        eq(transactions.source, 'provider'),
        gte(transactions.occurredAt, FROM),
      ),
    )
    .orderBy(desc(transactions.occurredAt))
    .limit(200),
  'a transaction by id': db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.id, 'tx')),
};

const SCANNING = {
  'a page searched by text': page({ ...emptyFilter(), query: 'coffee' }),
  'a page filtered by category': page({
    ...emptyFilter(),
    categoryIds: ['category'],
  }),
};

describe('the plan of a hot query', () => {
  for (const [name, query] of Object.entries(INDEXED))
    it(`reaches ${name} through an index`, () => {
      expect(fullScans(planOf(query))).toEqual([]);
    });

  for (const [name, query] of Object.entries(SCANNING))
    it.failing(`reaches ${name} through an index`, () => {
      expect(fullScans(planOf(query))).toEqual([]);
    });
});
