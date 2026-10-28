import { z } from 'zod';

import { toMicros, type Micros } from '@/lib/money';
import type { TransactionType } from '@/lib/db/schema/transactions';

export const draftSchema = z
  .object({
    type: z.enum(['expense', 'income', 'transfer', 'opening', 'correction']),
    amount: z.number().nonnegative(),
    currency: z.string().length(3),
    occurredAt: z.iso.datetime(),
    accountId: z.string().min(1),
    counterAccountId: z.string().nullable(),
    categoryId: z.string().nullable(),
    itemsLine: z.string().nullable(),
    note: z.string().nullable(),
    counted: z.boolean(),
    negative: z.boolean(),
    rate: z.number().positive().nullable(),
    baseRate: z.number().positive().nullable(),
    received: z.number().positive().nullable(),
    fee: z.number().nonnegative().nullable(),
    feeCurrency: z.string().length(3).nullable(),
  })
  .refine(
    (draft) => draft.type !== 'transfer' || draft.counterAccountId !== null,
    { path: ['counterAccountId'], message: 'transferNeedsCounterAccount' },
  )
  .refine(
    (draft) =>
      draft.type !== 'transfer' || draft.counterAccountId !== draft.accountId,
    { path: ['counterAccountId'], message: 'transferNeedsTwoAccounts' },
  );

export type TransactionDraft = z.infer<typeof draftSchema>;

export interface TransactionValues {
  type: TransactionType;
  amount: Micros;
  currency: string;
  occurredAt: string;
  accountId: string;
  counterAccountId: string | null;
  categoryId: string | null;
  note: string | null;
  counted: boolean;
  rate: number | null;
  baseRate: number | null;
  received: Micros | null;
  fee?: Micros | null;
  feeCurrency?: string | null;
  itemPrices?: readonly (number | null)[];
}

export const defaultNegative = (type: TransactionType): boolean =>
  type === 'expense' || type === 'transfer';

export const signedAmount = (
  type: TransactionType,
  amount: number,
  negative = defaultNegative(type),
): Micros => {
  const magnitude = Math.abs(amount);

  return toMicros(negative ? -magnitude : magnitude);
};

const hasFee = (
  draft: TransactionDraft,
): draft is TransactionDraft & {
  fee: number;
} => draft.fee !== null && draft.fee !== 0;

const feeOf = (
  draft: TransactionDraft,
): Pick<TransactionValues, 'fee' | 'feeCurrency'> =>
  hasFee(draft)
    ? {
        fee: toMicros(Math.abs(draft.fee)),
        feeCurrency: draft.feeCurrency ?? draft.currency,
      }
    : { fee: null, feeCurrency: null };

const receivedOf = (draft: TransactionDraft): Micros | null =>
  draft.type === 'transfer' && draft.received !== null
    ? toMicros(Math.abs(draft.received))
    : null;

const noteOf = (draft: TransactionDraft): string | null =>
  draft.note?.trim() ? draft.note.trim() : null;

export const toTransactionValues = (
  draft: TransactionDraft,
): TransactionValues => ({
  type: draft.type,
  amount: signedAmount(draft.type, draft.amount, draft.negative),
  currency: draft.currency,
  occurredAt: draft.occurredAt,
  accountId: draft.accountId,
  counterAccountId: draft.type === 'transfer' ? draft.counterAccountId : null,
  categoryId: draft.type === 'transfer' ? null : draft.categoryId,
  note: noteOf(draft),
  counted: draft.counted,
  rate: draft.rate,
  baseRate: draft.baseRate,
  received: receivedOf(draft),
  ...feeOf(draft),
});

export const requiresCategory = (type: TransactionType): boolean =>
  type === 'expense' || type === 'income';

export const requiresCounterAccount = (type: TransactionType): boolean =>
  type === 'transfer';

export const parsedRate = (input: string): number | null => {
  const value = Number(input.replace(',', '.'));

  return Number.isFinite(value) && value > 0 ? value : null;
};

export const rateBetweenSums = (
  sent: number,
  received: number,
): number | null => (sent === 0 ? null : Math.abs(received / sent));
