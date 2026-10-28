import type { TransactionType } from '@/lib/db/schema/transactions';

import { requiresCounterAccount } from './draft';

export const extrasOpenAt = (
  note: string,
  fee: string,
  tagCount: number,
): boolean => Boolean(note || fee || tagCount > 0);

export const counterRateCurrency = (
  type: TransactionType,
  counterCurrency: string | null,
  currency: string,
): string | null =>
  requiresCounterAccount(type) &&
  counterCurrency &&
  counterCurrency !== currency
    ? counterCurrency
    : null;

export const sentAmount = (text: string): number =>
  Number(text.replace(',', '.')) || 0;
