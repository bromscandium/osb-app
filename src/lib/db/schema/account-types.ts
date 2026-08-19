import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { primaryId, sortOrder } from './shared';

export const accountGroups = ['asset', 'liability', 'unaccounted'] as const;
export type AccountGroup = (typeof accountGroups)[number];

export const accountTypes = sqliteTable('account_types', {
  id: primaryId(),
  name: text('name').notNull(),
  group: text('group').$type<AccountGroup>().notNull(),
  icon: text('icon'),
  spendable: integer('spendable', { mode: 'boolean' }).notNull().default(true),
  sortOrder: sortOrder(),
});

export type AccountType = typeof accountTypes.$inferSelect;
export type NewAccountType = typeof accountTypes.$inferInsert;
