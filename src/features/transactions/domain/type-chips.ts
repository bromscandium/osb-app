import type { TransactionType } from '@/lib/db/schema/transactions';

type TypeTone = 'expense' | 'income' | 'transfer' | 'primary';

const TYPE_TONES: Record<TransactionType, TypeTone> = {
  expense: 'expense',
  income: 'income',
  transfer: 'transfer',
  opening: 'primary',
  correction: 'primary',
};

export const typeTint = (
  type: TransactionType,
  palette: Readonly<Record<TypeTone, string>>,
): string => palette[TYPE_TONES[type]];
