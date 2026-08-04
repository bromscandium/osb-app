import type { AccountGroup } from '@/lib/db/schema/account-types';
import type { CategoryKind } from '@/lib/db/schema/categories';
import type { TransactionType } from '@/lib/db/schema/transactions';

export const ACTIVE_TRANSACTION = 6;
export const TRASHED_TRANSACTION = 5;

export const TYPE_BY_ID: Record<number, TransactionType> = {
  2: 'opening',
  3: 'expense',
  4: 'income',
  5: 'transfer',
};

export const CATEGORY_GROUP_UNCATEGORISED = 0;
export const CATEGORY_GROUP_TRANSFER = 1;
export const CATEGORY_GROUP_INCOME = 2;
export const CATEGORY_GROUP_EXPENSE = 3;

export const mapCategoryKind = (groupId: number | null): CategoryKind =>
  groupId === CATEGORY_GROUP_INCOME ? 'income' : 'expense';

/** Bluecoins keeps transfers and uncategorised as categories; we do not. */
export const isRealCategory = (groupId: number | null): boolean =>
  groupId === CATEGORY_GROUP_INCOME || groupId === CATEGORY_GROUP_EXPENSE;

export const GROUP_BY_ID: Record<number, AccountGroup> = {
  0: 'unaccounted',
  1: 'asset',
  2: 'liability',
};

export const mapTransactionType = (id: number): TransactionType | null =>
  TYPE_BY_ID[id] ?? null;

export const mapAccountGroup = (id: number): AccountGroup =>
  GROUP_BY_ID[id] ?? 'unaccounted';

export const isActive = (deletedTransaction: number | null): boolean =>
  deletedTransaction === ACTIVE_TRANSACTION;

export interface ImportSummary {
  accounts: number;
  categories: number;
  payees: number;
  tags: number;
  tagLinks: number;
  transactions: number;
  skipped: number;
  baseCurrency: string | null;
}

export const emptySummary = (): ImportSummary => ({
  accounts: 0,
  categories: 0,
  payees: 0,
  tags: 0,
  tagLinks: 0,
  transactions: 0,
  skipped: 0,
  baseCurrency: null,
});
