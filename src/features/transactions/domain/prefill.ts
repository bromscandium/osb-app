import { transactionTypes, type TransactionType } from '@/lib/db';
import { normaliseToIso } from '@/lib/time';

export type PrefillParams = Readonly<
  Partial<
    Record<
      'type' | 'amount' | 'currency' | 'note' | 'payee' | 'occurredAt',
      unknown
    >
  >
>;

const one = (value: unknown): string => {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return one(value[0]);

  return '';
};

export interface Prefill {
  type: TransactionType;
  amount: string;
  currency: string | null;
  note: string;
  payeeName: string;
  occurredAt: string | null;
}

const AMOUNT = /^\d+(?:[.,]\d{1,6})?$/;

export const readPrefill = (params: PrefillParams): Prefill => {
  const wanted = one(params.type);
  const type = transactionTypes.find((value) => value === wanted);
  const amount = one(params.amount).replace(',', '.');
  const currency = one(params.currency).toUpperCase();
  const occurredAt = one(params.occurredAt);

  return {
    type: type ?? 'expense',
    amount: AMOUNT.test(amount) ? amount : '',
    currency: /^[A-Z]{3}$/.test(currency) ? currency : null,
    note: one(params.note),
    payeeName: one(params.payee),
    occurredAt: occurredAt ? normaliseToIso(occurredAt) : null,
  };
};
