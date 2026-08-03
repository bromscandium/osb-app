import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { accountTypes } from './account-types';
import { currencies } from './currencies';
import { boolean, createdAt, primaryId, sortOrder } from './shared';

export const accounts = sqliteTable(
  'accounts',
  {
    id: primaryId(),
    name: text('name').notNull(),
    typeId: text('type_id')
      .notNull()
      .references(() => accountTypes.id),
    currency: text('currency')
      .notNull()
      .references(() => currencies.code),
    openingBalance: integer('opening_balance').notNull().default(0),
    creditLimit: integer('credit_limit'),
    statementDay: integer('statement_day'),
    dueDay: integer('due_day'),
    color: text('color'),
    icon: text('icon'),
    hidden: boolean('hidden'),
    archived: boolean('archived'),
    sortOrder: sortOrder(),
    createdAt: createdAt(),
  },
  (table) => [index('accounts_type_idx').on(table.typeId)],
);

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
