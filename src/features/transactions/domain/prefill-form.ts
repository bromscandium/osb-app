import { newId } from '@/lib/id';
import { defaultNegative } from './draft';
import type { FormState } from './form-state';
import type { Prefill } from './prefill';
import type { SplitPart } from './split';

export const splitFromPrefill = (prefill: Prefill): boolean =>
  prefill.parts.length > 1;

export const partsFromPrefill = (prefill: Prefill): SplitPart[] | undefined =>
  splitFromPrefill(prefill)
    ? prefill.parts.map((part) => ({
        key: newId(),
        categoryId: part.categoryId,
        accountId: part.accountId,
        amount: part.amount,
        note: part.note,
        income: part.income,
      }))
    : undefined;

export const formFromPrefill = (
  prefill: Prefill,
  baseCurrency: string,
  now: () => string,
): FormState => ({
  status: 'accepted',
  type: prefill.type,
  amount: prefill.amount,
  currency: prefill.currency ?? baseCurrency,
  occurredAt: prefill.occurredAt ?? now(),
  accountId: prefill.accountId,
  counterAccountId: prefill.counterAccountId,
  categoryId: prefill.categoryId,
  itemsLine: prefill.itemsLine,
  itemPrices: [],
  note: prefill.note,
  counted: true,
  negative: defaultNegative(prefill.type ?? 'expense'),
  rate: prefill.rate,
  baseRate: '',
  received: prefill.received,
  fee: '',
  feeCurrency: '',
});
