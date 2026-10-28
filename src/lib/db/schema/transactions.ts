import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

import { accounts } from './accounts';
import { categories } from './categories';
import { connections } from './connections';
import { currencies } from './currencies';
import { recurrences } from './recurrences';
import { createdAt, primaryId } from './shared';
import { tags } from './tags';

export const transactionTypes = [
  'expense',
  'income',
  'transfer',
  'opening',
  'correction',
] as const;
export type TransactionType = (typeof transactionTypes)[number];

export const transactionStatuses = ['accepted', 'draft', 'cancelled'] as const;
export type TransactionStatus = (typeof transactionStatuses)[number];

export const transactionSources = [
  'manual',
  'voice',
  'ai',
  'import',
  'provider',
  'recurring',
  'receipt',
  'notice',
] as const;
export type TransactionSource = (typeof transactionSources)[number];

export const transactions = sqliteTable(
  'transactions',
  {
    id: primaryId(),
    type: text('type').$type<TransactionType>().notNull(),
    amount: integer('amount').notNull(),
    currency: text('currency')
      .notNull()
      .references(() => currencies.code),
    fxRate: real('fx_rate').notNull().default(1),
    accountAmount: integer('account_amount').notNull().default(0),
    counterAmount: integer('counter_amount'),
    fee: integer('fee'),
    feeCurrency: text('fee_currency').references(() => currencies.code),
    feeAccountAmount: integer('fee_account_amount'),
    feeFxRate: real('fee_fx_rate'),
    occurredAt: text('occurred_at').notNull(),
    accountId: text('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    counterAccountId: text('counter_account_id').references(() => accounts.id, {
      onDelete: 'set null',
    }),
    transferGroupId: text('transfer_group_id'),
    splitGroupId: text('split_group_id'),
    categoryId: text('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    note: text('note'),
    pending: integer('pending', { mode: 'boolean' }).notNull().default(false),
    counted: integer('counted', { mode: 'boolean' }).notNull().default(true),
    status: text('status')
      .$type<TransactionStatus>()
      .notNull()
      .default('accepted'),
    source: text('source')
      .$type<TransactionSource>()
      .notNull()
      .default('manual'),
    externalId: text('external_id'),
    connectionId: text('connection_id').references(() => connections.id, {
      onDelete: 'set null',
    }),
    recurrenceId: text('recurrence_id').references(() => recurrences.id, {
      onDelete: 'set null',
    }),
    createdAt: createdAt(),
  },
  (table) => [
    index('transactions_occurred_idx').on(table.occurredAt),
    index('transactions_status_idx').on(table.status),
    index('transactions_status_occurred_idx').on(
      table.status,
      table.occurredAt,
    ),
    index('transactions_carried_idx').on(
      table.status,
      table.counted,
      table.occurredAt,
      table.type,
      table.amount,
      table.currency,
      table.fxRate,
      table.accountId,
      table.counterAccountId,
    ),
    index('transactions_account_idx').on(table.accountId),
    index('transactions_account_occurred_idx').on(
      table.accountId,
      table.occurredAt,
    ),
    index('transactions_category_idx').on(table.categoryId),
    index('transactions_counter_account_occurred_idx').on(
      table.counterAccountId,
      table.occurredAt,
    ),
    index('transactions_transfer_group_idx').on(table.transferGroupId),
    index('transactions_split_group_idx').on(table.splitGroupId),
    uniqueIndex('transactions_external_unique').on(
      table.connectionId,
      table.externalId,
    ),
  ],
);

export const transactionTags = sqliteTable(
  'transaction_tags',
  {
    transactionId: text('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [
    uniqueIndex('transaction_tags_unique').on(table.transactionId, table.tagId),
    index('transaction_tags_tag_idx').on(table.tagId),
  ],
);

export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type TransactionTag = typeof transactionTags.$inferSelect;
