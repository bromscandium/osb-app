import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

import { categories } from './categories';
import { transactions } from './transactions';
import { boolean, primaryId, sortOrder } from './shared';

export const items = sqliteTable(
  'items',
  {
    id: primaryId(),
    name: text('name').notNull(),
    amount: integer('amount'),
    defaultCategoryId: text('default_category_id').references(
      () => categories.id,
      { onDelete: 'set null' },
    ),
    archived: boolean('archived'),
  },
  (table) => [
    uniqueIndex('items_name_unique').on(table.name),
    index('items_lower_name_idx').on(sql`lower(${table.name})`),
  ],
);

export const transactionItems = sqliteTable(
  'transaction_items',
  {
    id: primaryId(),
    transactionId: text('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    itemId: text('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
    amount: integer('amount'),
    position: sortOrder(),
  },
  (table) => [
    index('transaction_items_transaction_idx').on(table.transactionId),
    index('transaction_items_item_idx').on(table.itemId),
    uniqueIndex('transaction_items_unique').on(
      table.transactionId,
      table.itemId,
    ),
  ],
);

export type Item = typeof items.$inferSelect;
export type NewItem = typeof items.$inferInsert;
export type TransactionItem = typeof transactionItems.$inferSelect;
export type NewTransactionItem = typeof transactionItems.$inferInsert;
