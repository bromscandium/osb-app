import type { SQL } from 'drizzle-orm';

import {
  every,
  magnitudeBetween,
  oneOf,
  search,
  withinRange,
} from '@/lib/db/filters';
import { accounts } from '@/lib/db/schema/accounts';
import { categories } from '@/lib/db/schema/categories';
import { payees } from '@/lib/db/schema/payees';
import { transactions } from '@/lib/db/schema/transactions';
import { toMicros } from '@/lib/money';
import type { TransactionFilter } from './filter';
import { resolvePeriod } from './period';

const SEARCHED = [
  payees.name,
  categories.name,
  accounts.name,
  transactions.note,
];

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
    ...magnitudeBetween(
      transactions.amount,
      filter.minAmount === null ? null : Number(toMicros(filter.minAmount)),
      filter.maxAmount === null ? null : Number(toMicros(filter.maxAmount)),
    ),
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
