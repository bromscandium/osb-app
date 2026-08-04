import { sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { primaryId } from './shared';

export const tags = sqliteTable(
  'tags',
  {
    id: primaryId(),
    name: text('name').notNull(),
    color: text('color'),
    icon: text('icon'),
  },
  (table) => [uniqueIndex('tags_name_unique').on(table.name)],
);

export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;
