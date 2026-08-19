import {
  transactionTypes,
  type TransactionType,
} from '@/lib/db/schema/transactions';
import { normaliseToIso } from '@/lib/time';

export type PrefillParams = Readonly<
  Partial<
    Record<
      | 'type'
      | 'amount'
      | 'currency'
      | 'note'
      | 'payee'
      | 'occurredAt'
      | 'accountId'
      | 'counterAccountId'
      | 'categoryId'
      | 'rate'
      | 'received'
      | 'parts',
      unknown
    >
  >
>;

export interface PrefillPart {
  amount: string;
  income: boolean;
  categoryId: string | null;
  accountId: string | null;
  note: string;
}

export interface Prefill {
  type: TransactionType;
  amount: string;
  currency: string | null;
  note: string;
  payeeName: string;
  occurredAt: string | null;
  accountId: string | null;
  counterAccountId: string | null;
  categoryId: string | null;
  rate: string;
  received: string;
  parts: PrefillPart[];
}

const AMOUNT = /^\d+(?:[.,]\d{1,6})?$/;

const one = (value: unknown): string => {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return one(value[0]);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);

  return '';
};

const named = (value: unknown): string | null => one(value) || null;

const figure = (value: unknown): string => {
  const written = one(value).replace(',', '.');

  return AMOUNT.test(written) ? written : '';
};

const readParts = (value: unknown): PrefillPart[] => {
  const written = one(value);
  if (!written) return [];

  let held: unknown;

  try {
    held = JSON.parse(written);
  } catch {
    return [];
  }

  if (!Array.isArray(held)) return [];

  return held.flatMap((entry) => {
    if (typeof entry !== 'object' || entry === null) return [];

    const part = entry as Record<string, unknown>;
    const amount = figure(part.amount);

    if (!amount) return [];

    return [
      {
        amount,
        income: part.income === true,
        categoryId: named(part.categoryId),
        accountId: named(part.accountId),
        note: one(part.note),
      },
    ];
  });
};

export const readPrefill = (params: PrefillParams): Prefill => {
  const wanted = one(params.type);
  const type = transactionTypes.find((value) => value === wanted);
  const currency = one(params.currency).toUpperCase();
  const occurredAt = one(params.occurredAt);

  return {
    type: type ?? 'expense',
    amount: figure(params.amount),
    currency: /^[A-Z]{3}$/.test(currency) ? currency : null,
    note: one(params.note),
    payeeName: one(params.payee),
    occurredAt: occurredAt ? normaliseToIso(occurredAt) : null,
    accountId: named(params.accountId),
    counterAccountId: named(params.counterAccountId),
    categoryId: named(params.categoryId),
    rate: figure(params.rate),
    received: figure(params.received),
    parts: readParts(params.parts),
  };
};
