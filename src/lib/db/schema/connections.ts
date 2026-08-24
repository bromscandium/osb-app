import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { createdAt, primaryId } from './shared';
import type { TransactionStatus } from './transactions';

export type AutoStatus = Extract<TransactionStatus, 'accepted' | 'draft'>;

export const connections = sqliteTable(
  'connections',
  {
    id: primaryId(),
    providerId: text('provider_id').notNull(),
    institutionId: text('institution_id').notNull().default(''),
    label: text('label').notNull(),
    lastSyncedAt: text('last_synced_at'),
    lastCheckedAt: text('last_checked_at'),
    writeAs: text('write_as').$type<AutoStatus>().notNull().default('draft'),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    createdAt: createdAt(),
  },
  (table) => [index('connections_provider_idx').on(table.providerId)],
);

export type Connection = typeof connections.$inferSelect;
export type NewConnection = typeof connections.$inferInsert;
