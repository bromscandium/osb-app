import { relations } from 'drizzle-orm';

import { accountTypes } from './account-types';
import { accounts } from './accounts';
import { attachments } from './attachments';
import { budgets } from './budgets';
import { categories } from './categories';
import { items, transactionItems } from './items';
import { payees } from './payees';
import { tags } from './tags';
import { transactionTags, transactions } from './transactions';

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

export const budgetsRelations = relations(budgets, ({ one }) => ({
  category: one(categories, {
    fields: [budgets.categoryId],
    references: [categories.id],
  }),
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
    items: many(transactionItems),
    attachments: many(attachments),
    tags: many(transactionTags),
  }),
);

export const transactionItemsRelations = relations(
  transactionItems,
  ({ one }) => ({
    transaction: one(transactions, {
      fields: [transactionItems.transactionId],
      references: [transactions.id],
    }),
    item: one(items, {
      fields: [transactionItems.itemId],
      references: [items.id],
    }),
  }),
);

export const itemsRelations = relations(items, ({ many }) => ({
  entries: many(transactionItems),
}));

export const transactionTagsRelations = relations(
  transactionTags,
  ({ one }) => ({
    transaction: one(transactions, {
      fields: [transactionTags.transactionId],
      references: [transactions.id],
    }),
    tag: one(tags, {
      fields: [transactionTags.tagId],
      references: [tags.id],
    }),
  }),
);

export const attachmentsRelations = relations(attachments, ({ one }) => ({
  transaction: one(transactions, {
    fields: [attachments.transactionId],
    references: [transactions.id],
  }),
}));
