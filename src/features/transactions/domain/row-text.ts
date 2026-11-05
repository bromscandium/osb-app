import type { TransactionStatus } from '@/lib/db/schema/transactions';
import type { TransactionRow } from './grouping';

export const rowTitle = (row: TransactionRow, fallback: string): string =>
  row.itemsLine ?? row.categoryName ?? row.note ?? fallback;

export const rowSubtitle = (
  row: TransactionRow & { splitCategories?: string[] },
  counterAccountName: string | null | undefined,
  split: boolean,
): string => {
  if (row.type === 'transfer' && counterAccountName)
    return `${row.accountName ?? ''} → ${counterAccountName}`;

  if (split) return (row.splitCategories ?? []).join(', ');

  return [row.accountName, row.categoryName].filter(Boolean).join(' · ');
};

export const rowBadgeName = (row: TransactionRow): string =>
  row.categoryName ?? row.itemsLine ?? row.accountName ?? '—';

export const pendingOf = (
  status: TransactionStatus | undefined,
): TransactionStatus | null =>
  status && status !== 'accepted' ? status : null;
