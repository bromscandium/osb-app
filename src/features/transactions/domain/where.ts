import { and, eq, inArray, sql, type SQL } from 'drizzle-orm';

import {
  every,
  amountBetween,
  oneOf,
  search,
  withinRange,
} from '@/lib/db/filters';
import { accounts } from '@/lib/db/schema/accounts';
import { categories } from '@/lib/db/schema/categories';
import { items } from '@/lib/db/schema/items';
import { transactionTags, transactions } from '@/lib/db/schema/transactions';
import { toMicros } from '@/lib/money';
import type { TransactionFilter } from './filter';
import { resolvePeriod } from './period';

const SEARCHED = [
  items.name,
  categories.name,
  accounts.name,
  transactions.note,
];

const taggedWith = (tagIds: readonly string[]): SQL | undefined =>
  tagIds.length === 0
    ? undefined
    : sql`exists (select 1 from ${transactionTags} where ${and(
        eq(transactionTags.transactionId, transactions.id),
        inArray(transactionTags.tagId, [...tagIds]),
      )})`;

export const filterConditions = (
  filter: TransactionFilter,
  today = new Date(),
): SQL[] => {
  const range = resolvePeriod(filter.period, today, filter.custom);

  const conditions = [
    oneOf(transactions.type, filter.types),
    oneOf(transactions.status, filter.statuses),
    oneOf(transactions.accountId, filter.accountIds),
    oneOf(transactions.categoryId, filter.categoryIds),
    oneOf(transactions.counterAccountId, filter.counterAccountIds),
    withinRange(transactions.occurredAt, range.from, range.to),
    ...amountBetween(
      transactions.amount,
      filter.minAmount === null ? null : Number(toMicros(filter.minAmount)),
      filter.maxAmount === null ? null : Number(toMicros(filter.maxAmount)),
    ),
    taggedWith(filter.tagIds),
    ...search(SEARCHED, filter.query),
  ];

  return conditions.filter(
    (condition): condition is SQL => condition !== undefined,
  );
};

export const filterWhere = (
  filter: TransactionFilter,
  today = new Date(),
): SQL | undefined => every(filterConditions(filter, today));
