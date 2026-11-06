import { fromMicros, microsFromRaw } from '@/lib/money';
import type { TransactionType } from '@/lib/db';
import type { TransactionStatus } from '@/lib/db/schema/transactions';

import type { FormState } from './form-state';
import { appliedRate, rateText } from './rate-fields';
import { emptyPart, type SplitPart } from './split';

export interface EditedRow {
  status: TransactionStatus;
  type: TransactionType;
  amount: number;
  currency: string;
  occurredAt: string;
  accountId: string | null;
  counterAccountId: string | null;
  categoryId: string | null;
  itemsLine: string | null;
  note: string | null;
  counted: boolean;
  fxRate: number;
  accountAmount: number | null;
  counterAmount: number | null;
}

export interface SiblingRow {
  id: string;
  amount: number;
  categoryId: string | null;
  accountId: string | null;
  note: string | null;
  fee: number | null;
  feeCurrency: string | null;
}

interface Charged {
  fee: number | null;
  feeCurrency: string | null;
}

const unitsText = (raw: number | null): string =>
  raw === null ? '' : String(fromMicros(microsFromRaw(raw)));

const absText = (raw: number): string =>
  Math.abs(fromMicros(microsFromRaw(raw))).toFixed(2);

export const siblingParts = (held: readonly SiblingRow[]): SplitPart[] =>
  held.map((row) => ({
    ...emptyPart(row.id, Number(row.amount) > 0),
    amount: absText(row.amount),
    categoryId: row.categoryId,
    accountId: row.accountId,
    note: row.note ?? '',
  }));

export const groupTotalOf = (held: readonly SiblingRow[]): number =>
  held.reduce((sum, row) => sum + Number(row.amount), 0);

const rateFieldOf = (data: EditedRow): string =>
  data.accountAmount === null || data.accountAmount === data.amount
    ? ''
    : rateText(appliedRate(data.amount, data.accountAmount));

const feeFieldsOf = (charged: Charged | null | undefined) => ({
  fee: unitsText(charged?.fee ?? null),
  feeCurrency: charged?.feeCurrency ?? '',
});

export const editInitial = (
  data: EditedRow,
  lines: readonly { amount: number | null }[],
  { split, groupTotal }: { split: boolean; groupTotal: number },
  charged: Charged | null | undefined,
): FormState => ({
  status: data.status,
  type: data.type,
  amount: absText(split ? groupTotal : data.amount),
  currency: data.currency,
  occurredAt: data.occurredAt,
  accountId: data.accountId,
  counterAccountId: data.counterAccountId,
  categoryId: data.categoryId,
  itemsLine: data.itemsLine ?? '',
  itemPrices: lines.map((line) => unitsText(line.amount)),
  note: data.note ?? '',
  counted: data.counted,
  negative: data.amount < 0,
  rate: rateFieldOf(data),
  baseRate: data.fxRate === 1 ? '' : rateText(data.fxRate),
  received: unitsText(data.counterAmount),
  ...feeFieldsOf(charged),
});
