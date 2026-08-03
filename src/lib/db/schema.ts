import { relations, sql } from 'drizzle-orm';
import {
  type AnySQLiteColumn,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

const id = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`);

export const currencies = sqliteTable('currencies', {
  code: text('code').primaryKey(),
  name: text('name').notNull(),
  decimals: integer('decimals').notNull().default(2),
  rateToBase: real('rate_to_base').notNull().default(1),
});

export const accountGroups = ['asset', 'liability', 'unaccounted'] as const;
export type AccountGroup = (typeof accountGroups)[number];

export const accountTypes = sqliteTable('account_types', {
  id: id(),
  name: text('name').notNull(),
  group: text('group').$type<AccountGroup>().notNull(),
  icon: text('icon'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const accounts = sqliteTable(
  'accounts',
  {
    id: id(),
    name: text('name').notNull(),
    typeId: text('type_id')
      .notNull()
      .references(() => accountTypes.id),
    currency: text('currency')
      .notNull()
      .references(() => currencies.code),
    // Micro-units: real value is openingBalance / 1_000_000.
    openingBalance: integer('opening_balance').notNull().default(0),
    creditLimit: integer('credit_limit'),
    statementDay: integer('statement_day'),
    dueDay: integer('due_day'),
    color: text('color'),
    icon: text('icon'),
    hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false),
    archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: createdAt(),
  },
  (table) => [index('accounts_type_idx').on(table.typeId)],
);

export const categoryKinds = ['expense', 'income'] as const;
export type CategoryKind = (typeof categoryKinds)[number];

export const categories = sqliteTable(
  'categories',
  {
    id: id(),
    name: text('name').notNull(),
    kind: text('kind').$type<CategoryKind>().notNull().default('expense'),
    parentId: text('parent_id').references(
      (): AnySQLiteColumn => categories.id,
      {
        onDelete: 'set null',
      },
    ),
    icon: text('icon'),
    color: text('color'),
    archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('categories_parent_idx').on(table.parentId)],
);

export const budgetPeriods = [
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
] as const;
export type BudgetPeriod = (typeof budgetPeriods)[number];

export const budgets = sqliteTable(
  'budgets',
  {
    id: id(),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    amount: integer('amount').notNull(),
    currency: text('currency')
      .notNull()
      .references(() => currencies.code),
    period: text('period').$type<BudgetPeriod>().notNull().default('monthly'),
    startsOn: text('starts_on').notNull(),
    endsOn: text('ends_on'),
    rollover: integer('rollover', { mode: 'boolean' }).notNull().default(false),
    createdAt: createdAt(),
  },
  (table) => [index('budgets_category_idx').on(table.categoryId)],
);

export const payees = sqliteTable(
  'payees',
  {
    id: id(),
    name: text('name').notNull(),
    defaultCategoryId: text('default_category_id').references(
      () => categories.id,
      { onDelete: 'set null' },
    ),
    archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  },
  (table) => [uniqueIndex('payees_name_unique').on(table.name)],
);

export const tags = sqliteTable(
  'tags',
  {
    id: id(),
    name: text('name').notNull(),
    color: text('color'),
  },
  (table) => [uniqueIndex('tags_name_unique').on(table.name)],
);

export const transactionTypes = [
  'expense',
  'income',
  'transfer',
  'opening',
] as const;
export type TransactionType = (typeof transactionTypes)[number];

export const transactionStatuses = [
  'cleared',
  'pending',
  'reconciled',
] as const;
export type TransactionStatus = (typeof transactionStatuses)[number];

export const transactionSources = [
  'manual',
  'voice',
  'ai',
  'import',
  'provider',
] as const;
export type TransactionSource = (typeof transactionSources)[number];

export const transactions = sqliteTable(
  'transactions',
  {
    id: id(),
    type: text('type').$type<TransactionType>().notNull(),
    // Micro-units, signed: expenses negative, income positive.
    amount: integer('amount').notNull(),
    currency: text('currency')
      .notNull()
      .references(() => currencies.code),
    fxRate: real('fx_rate').notNull().default(1),
    occurredAt: text('occurred_at').notNull(),
    accountId: text('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    counterAccountId: text('counter_account_id').references(() => accounts.id, {
      onDelete: 'set null',
    }),
    transferGroupId: text('transfer_group_id'),
    categoryId: text('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    payeeId: text('payee_id').references(() => payees.id, {
      onDelete: 'set null',
    }),
    note: text('note'),
    status: text('status')
      .$type<TransactionStatus>()
      .notNull()
      .default('cleared'),
    source: text('source')
      .$type<TransactionSource>()
      .notNull()
      .default('manual'),
    // Stable per provider; together with source it makes sync idempotent.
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
    index('transactions_account_idx').on(table.accountId),
    index('transactions_category_idx').on(table.categoryId),
    index('transactions_transfer_group_idx').on(table.transferGroupId),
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
  ],
);

export const attachmentKinds = ['photo', 'document'] as const;
export type AttachmentKind = (typeof attachmentKinds)[number];

export const attachments = sqliteTable(
  'attachments',
  {
    id: id(),
    transactionId: text('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    uri: text('uri').notNull(),
    kind: text('kind').$type<AttachmentKind>().notNull().default('photo'),
    createdAt: createdAt(),
  },
  (table) => [index('attachments_transaction_idx').on(table.transactionId)],
);

export const recurrenceFrequencies = [
  'daily',
  'weekly',
  'monthly',
  'yearly',
] as const;
export type RecurrenceFrequency = (typeof recurrenceFrequencies)[number];

export const recurrences = sqliteTable('recurrences', {
  id: id(),
  frequency: text('frequency').$type<RecurrenceFrequency>().notNull(),
  interval: integer('interval').notNull().default(1),
  startsOn: text('starts_on').notNull(),
  endsOn: text('ends_on'),
  occurrenceLimit: integer('occurrence_limit'),
  nextRunAt: text('next_run_at'),
  autoPost: integer('auto_post', { mode: 'boolean' }).notNull().default(false),
  template: text('template', { mode: 'json' }).notNull(),
  createdAt: createdAt(),
});

export const connections = sqliteTable(
  'connections',
  {
    id: id(),
    providerId: text('provider_id').notNull(),
    label: text('label').notNull(),
    lastSyncedAt: text('last_synced_at'),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    createdAt: createdAt(),
  },
  (table) => [index('connections_provider_idx').on(table.providerId)],
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const accountsRelations = relations(accounts, ({ one, many }) => ({
  type: one(accountTypes, {
    fields: [accounts.typeId],
    references: [accountTypes.id],
  }),
  transactions: many(transactions),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: 'categoryTree',
  }),
  children: many(categories, { relationName: 'categoryTree' }),
  budgets: many(budgets),
  transactions: many(transactions),
}));

export const transactionsRelations = relations(
  transactions,
  ({ one, many }) => ({
    account: one(accounts, {
      fields: [transactions.accountId],
      references: [accounts.id],
    }),
    category: one(categories, {
      fields: [transactions.categoryId],
      references: [categories.id],
    }),
    payee: one(payees, {
      fields: [transactions.payeeId],
      references: [payees.id],
    }),
    attachments: many(attachments),
    tags: many(transactionTags),
  }),
);

export type Account = typeof accounts.$inferSelect;
export type AccountType = typeof accountTypes.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Budget = typeof budgets.$inferSelect;
export type Payee = typeof payees.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type Attachment = typeof attachments.$inferSelect;
export type Recurrence = typeof recurrences.$inferSelect;
export type Connection = typeof connections.$inferSelect;
export type Currency = typeof currencies.$inferSelect;
