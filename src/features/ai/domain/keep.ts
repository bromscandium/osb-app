import type { TranslationKey } from '@/lib/i18n/keys';
import { toMicros } from '@/lib/money';
import { signedAmount } from '@/features/transactions/domain/draft';

import { missingIn, type EntryReply } from './entry';

export const keepBlocker = (draft: EntryReply): TranslationKey | null => {
  if (missingIn(draft).includes('transactions.account')) {
    return 'transactions.errors.account';
  }

  if (draft.type === 'transfer' && !draft.counterAccountId) {
    return 'transactions.errors.transferNeedsCounterAccount';
  }

  return null;
};

export const isSplit = (draft: EntryReply): boolean =>
  (draft.parts ?? []).length > 1;

const receivedOf = (draft: EntryReply) =>
  draft.type === 'transfer' && draft.received !== null
    ? toMicros(draft.received)
    : null;

export const splitEntryOf = (draft: EntryReply) => ({
  type: draft.type,
  amount: signedAmount(draft.type, draft.amount),
  currency: draft.currency,
  occurredAt: draft.occurredAt,
  accountId: draft.accountId ?? (draft.parts[0]?.accountId as string),
  counterAccountId: null,
  categoryId: null,
  note: draft.note,
  counted: true,
  rate: draft.rate,
  baseRate: null,
  received: null,
});

export const splitPartsOf = (draft: EntryReply) =>
  (draft.parts ?? []).map((part) => ({
    categoryId: part.categoryId,
    accountId: part.accountId,
    amount: toMicros(part.amount),
    note: part.note ?? '',
    income: part.income,
  }));

export const entryOf = (draft: EntryReply) => ({
  type: draft.type,
  amount: signedAmount(draft.type, draft.amount),
  currency: draft.currency,
  occurredAt: draft.occurredAt,
  accountId: draft.accountId as string,
  counterAccountId: draft.counterAccountId,
  categoryId: draft.categoryId,
  note: draft.note,
  counted: true,
  rate: draft.rate,
  baseRate: null,
  received: receivedOf(draft),
});
