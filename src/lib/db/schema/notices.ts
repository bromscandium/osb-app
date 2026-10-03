import { isNull } from 'drizzle-orm';
import { index, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { transactions } from './transactions';
import { createdAt, primaryId } from './shared';

export const notices = sqliteTable(
  'notices',
  {
    id: primaryId(),
    packageName: text('package_name').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    postedAt: text('posted_at').notNull(),
    handledAt: text('handled_at'),
    transactionId: text('transaction_id').references(() => transactions.id, {
      onDelete: 'set null',
    }),
    createdAt: createdAt(),
  },
  (table) => [
    index('notices_posted_idx').on(table.postedAt),
    index('notices_unhandled_posted_idx')
      .on(table.postedAt)
      .where(isNull(table.handledAt)),
    uniqueIndex('notices_unique').on(
      table.packageName,
      table.postedAt,
      table.body,
    ),
  ],
);

export type Notice = typeof notices.$inferSelect;
export type NewNotice = typeof notices.$inferInsert;
