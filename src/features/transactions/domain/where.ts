import { and, eq, inArray, isNotNull, or, sql, type SQL } from 'drizzle-orm';

import {
  every,
  amountBetween,
  contains,
  foldedLike,
  oneOf,
  withinRange,
  words,
} from '@/lib/db/filters';
import { accounts } from '@/lib/db/schema/accounts';
import { categories } from '@/lib/db/schema/categories';
import { items, transactionItems } from '@/lib/db/schema/items';
import { transactionTags, transactions } from '@/lib/db/schema/transactions';
import { toMicros } from '@/lib/money';
import type { TransactionFilter } from './filter';
import { resolvePeriod } from './period';

const SEARCHED = [categories.name, accounts.name, transactions.note];

const boughtLike = (word: string): SQL =>
  sql`${transactions.id} in (
    select line.transaction_id
    from ${transactionItems} as line
    where line.item_id in (
      select item.id from ${items} as item
      where ${foldedLike(sql`item.name`, word)}
    )
  )`;

const readsLike = (query: string): SQL[] =>
  words(query)
    .map((word) => or(contains(SEARCHED, word), boughtLike(word)))
    .filter((condition): condition is SQL => condition !== undefined);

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
    filter.split ? isNotNull(transactions.splitGroupId) : undefined,
    oneOf(transactions.status, filter.statuses),
    oneOf(transactions.accountId, filter.accountIds),
    oneOf(transactions.categoryId, filter.categoryIds),
    oneOf(transactions.counterAccountId, filter.counterAccountIds),
    filter.sourceAccountIds.length > 0
      ? and(
          eq(transactions.type, 'transfer'),
          inArray(transactions.accountId, [...filter.sourceAccountIds]),
        )
      : undefined,
    withinRange(transactions.occurredAt, range.from, range.to),
    ...amountBetween(
      transactions.amount,
      filter.minAmount === null ? null : Number(toMicros(filter.minAmount)),
      filter.maxAmount === null ? null : Number(toMicros(filter.maxAmount)),
    ),
    taggedWith(filter.tagIds),
    ...readsLike(filter.query),
  ];

  return conditions.filter(
    (condition): condition is SQL => condition !== undefined,
  );
};

export const filterWhere = (
  filter: TransactionFilter,
  today = new Date(),
): SQL | undefined => every(filterConditions(filter, today));
