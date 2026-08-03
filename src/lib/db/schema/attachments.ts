import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { createdAt, primaryId } from './shared';
import { transactions } from './transactions';

export const attachmentKinds = ['photo', 'document'] as const;
export type AttachmentKind = (typeof attachmentKinds)[number];

export const attachments = sqliteTable(
  'attachments',
  {
    id: primaryId(),
    transactionId: text('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    uri: text('uri').notNull(),
    kind: text('kind').$type<AttachmentKind>().notNull().default('photo'),
    createdAt: createdAt(),
  },
  (table) => [index('attachments_transaction_idx').on(table.transactionId)],
);

export type Attachment = typeof attachments.$inferSelect;
export type NewAttachment = typeof attachments.$inferInsert;
