import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { accounts } from './accounts';
import { categories } from './categories';
import { currencies } from './currencies';
import { boolean, createdAt, primaryId } from './shared';

export const budgetPeriods = [
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
] as const;
export type BudgetPeriod = (typeof budgetPeriods)[number];

export const budgets = sqliteTable(
  'budgets',
  {
    id: primaryId(),
    name: text('name'),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    accountId: text('account_id').references(() => accounts.id, {
      onDelete: 'set null',
    }),
    amount: integer('amount').notNull(),
    currency: text('currency')
      .notNull()
      .references(() => currencies.code),
    period: text('period').$type<BudgetPeriod>().notNull().default('monthly'),
    startsOn: text('starts_on').notNull(),
    endsOn: text('ends_on'),
    rollover: boolean('rollover'),
    createdAt: createdAt(),
  },
  (table) => [index('budgets_category_idx').on(table.categoryId)],
);

export type Budget = typeof budgets.$inferSelect;
export type NewBudget = typeof budgets.$inferInsert;
