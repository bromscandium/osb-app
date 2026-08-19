import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { createdAt, primaryId } from './shared';

export const connections = sqliteTable(
  'connections',
  {
    id: primaryId(),
    providerId: text('provider_id').notNull(),
    institutionId: text('institution_id').notNull().default(''),
    label: text('label').notNull(),
    lastSyncedAt: text('last_synced_at'),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    createdAt: createdAt(),
  },
  (table) => [index('connections_provider_idx').on(table.providerId)],
);

export type Connection = typeof connections.$inferSelect;
export type NewConnection = typeof connections.$inferInsert;
