import { sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { categories } from './categories';
import { boolean, primaryId } from './shared';

export const payees = sqliteTable(
  'payees',
  {
    id: primaryId(),
    name: text('name').notNull(),
    defaultCategoryId: text('default_category_id').references(
      () => categories.id,
      { onDelete: 'set null' },
    ),
    archived: boolean('archived'),
  },
  (table) => [uniqueIndex('payees_name_unique').on(table.name)],
);

export type Payee = typeof payees.$inferSelect;
export type NewPayee = typeof payees.$inferInsert;
