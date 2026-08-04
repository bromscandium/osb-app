import {
  type AnySQLiteColumn,
  index,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';

import { boolean, primaryId, sortOrder } from './shared';

export const categoryKinds = ['expense', 'income'] as const;
export type CategoryKind = (typeof categoryKinds)[number];

export const categories = sqliteTable(
  'categories',
  {
    id: primaryId(),
    name: text('name').notNull(),
    kind: text('kind').$type<CategoryKind>().notNull().default('expense'),
    parentId: text('parent_id').references(
      (): AnySQLiteColumn => categories.id,
      { onDelete: 'set null' },
    ),
    description: text('description'),
    icon: text('icon'),
    color: text('color'),
    archived: boolean('archived'),
    sortOrder: sortOrder(),
  },
  (table) => [index('categories_parent_idx').on(table.parentId)],
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
