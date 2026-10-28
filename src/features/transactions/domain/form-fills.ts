import type { EntryReply } from '@/features/ai/domain/entry';
import type { ReceiptItem } from '@/features/ai/domain/receipt';
import { microsFromRaw, toMicros, type Micros } from '@/lib/money';

import type { FormState } from './form-state';
import { sameParts, sameValues } from './dirty';
import { allItemsIn, asItems } from './items';
import type { SplitPart } from './split';

export const formSignedAmount = (form: FormState): Micros => {
  const parsed = toMicros(Math.abs(Number(form.amount.replace(',', '.'))) || 0);

  return microsFromRaw((form.type === 'income' ? 1 : -1) * Number(parsed));
};

export const withAppended = (
  current: FormState,
  items: readonly ReceiptItem[],
): FormState => {
  const held = allItemsIn(current.itemsLine);
  const prices = [...current.itemPrices];

  while (prices.length < held.length) prices.push('');

  for (const item of items) {
    prices.push(item.amount === null ? '' : String(item.amount));
  }

  return {
    ...current,
    itemsLine: asItems([...held, ...items.map((one) => one.name)], ''),
    itemPrices: prices,
  };
};

const textOr = (value: number | null, fallback: string): string =>
  value === null ? fallback : String(value);

export const withFilled = (
  current: FormState,
  draft: EntryReply,
): FormState => ({
  ...current,
  type: draft.type,
  amount: String(draft.amount),
  currency: draft.currency,
  occurredAt: draft.occurredAt,
  accountId: draft.accountId ?? current.accountId,
  counterAccountId: draft.counterAccountId ?? current.counterAccountId,
  categoryId: draft.categoryId ?? current.categoryId,
  rate: textOr(draft.rate, current.rate),
  received: textOr(draft.received, current.received),
  itemsLine: draft.payee ?? current.itemsLine,
  itemPrices: draft.itemPrices ? [...draft.itemPrices] : current.itemPrices,
  note: draft.note ?? current.note,
});

export const formDirty = (
  now: { form: FormState; split: boolean; parts: readonly SplitPart[] },
  pristine: { form: FormState; split: boolean; parts: readonly SplitPart[] },
): boolean =>
  !sameValues(now.form, pristine.form) ||
  now.split !== pristine.split ||
  (now.split && !sameParts(now.parts, pristine.parts));
