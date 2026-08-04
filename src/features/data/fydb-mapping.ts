import type { AccountGroup } from '@/lib/db/schema/account-types';
import type { TransactionType } from '@/lib/db/schema/transactions';

export const ACTIVE_TRANSACTION = 6;
export const TRASHED_TRANSACTION = 5;

export const TYPE_BY_ID: Record<number, TransactionType> = {
  2: 'opening',
  3: 'expense',
  4: 'income',
  5: 'transfer',
};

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
}

export const emptySummary = (): ImportSummary => ({
  accounts: 0,
  categories: 0,
  payees: 0,
  tags: 0,
  tagLinks: 0,
  transactions: 0,
  skipped: 0,
});
