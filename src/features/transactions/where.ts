import { and, between, gte, inArray, like, lte, or, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';

import { accounts } from '@/lib/db/schema/accounts';
import { categories } from '@/lib/db/schema/categories';
import { payees } from '@/lib/db/schema/payees';
import { transactions } from '@/lib/db/schema/transactions';
import { toMicros } from '@/lib/money';
import { queryWords, type TransactionFilter } from './filter';
import { resolvePeriod } from './period';

const SEARCHED = [
  payees.name,
  categories.name,
  accounts.name,
  transactions.note,
];

const wordMatches = (word: string): SQL =>
  or(...SEARCHED.map((column) => like(sql`lower(${column})`, `%${word}%`)))!;

export const filterConditions = (
  filter: TransactionFilter,
  today = new Date(),
): SQL[] => {
  const conditions: SQL[] = [];

  if (filter.types.length > 0) {
    conditions.push(inArray(transactions.type, filter.types));
  }

  if (filter.accountIds.length > 0) {
    conditions.push(inArray(transactions.accountId, filter.accountIds));
  }

  if (filter.categoryIds.length > 0) {
    conditions.push(inArray(transactions.categoryId, filter.categoryIds));
  }

  if (filter.counterAccountIds.length > 0) {
    conditions.push(
      inArray(transactions.counterAccountId, filter.counterAccountIds),
    );
  }

  const range = resolvePeriod(filter.period, today, filter.custom);

  if (range.from && range.to) {
    conditions.push(between(transactions.occurredAt, range.from, range.to));
  } else if (range.from) {
    conditions.push(gte(transactions.occurredAt, range.from));
  } else if (range.to) {
    conditions.push(lte(transactions.occurredAt, range.to));
  }

  if (filter.minAmount !== null) {
    conditions.push(
      gte(sql`abs(${transactions.amount})`, Number(toMicros(filter.minAmount))),
    );
  }

  if (filter.maxAmount !== null) {
    conditions.push(
      lte(sql`abs(${transactions.amount})`, Number(toMicros(filter.maxAmount))),
    );
  }

  for (const word of queryWords(filter.query)) {
    conditions.push(wordMatches(word));
  }

  return conditions;
};

export const filterWhere = (
  filter: TransactionFilter,
  today = new Date(),
): SQL | undefined => {
  const conditions = filterConditions(filter, today);

  return conditions.length > 0 ? and(...conditions) : undefined;
};
