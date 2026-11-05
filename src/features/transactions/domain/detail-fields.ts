import type { TransactionType } from '@/lib/db/schema/transactions';

import { requiresCounterAccount } from './draft';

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
