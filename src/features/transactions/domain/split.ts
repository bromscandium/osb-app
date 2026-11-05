import { microsFromRaw, toMicros, type Micros } from '@/lib/money';

export interface SplitPart {
  key: string;
  categoryId: string | null;
  accountId: string | null;
  amount: string;
  note: string;
  income: boolean;
}

export const emptyPart = (key: string, income = false): SplitPart => ({
  key,
  categoryId: null,
  accountId: null,
  amount: '',
  note: '',
  income,
});

export const partAmount = (part: SplitPart): Micros => {
  const parsed = Number(part.amount.replace(',', '.'));

  return Number.isFinite(parsed) ? toMicros(Math.abs(parsed)) : toMicros(0);
};

export const partSigned = (part: SplitPart): Micros =>
  microsFromRaw((part.income ? 1 : -1) * Number(partAmount(part)));

export const splitTotal = (parts: readonly SplitPart[]): Micros =>
  microsFromRaw(
    parts.reduce((total, part) => total + Number(partSigned(part)), 0),
  );

export const remainder = (total: Micros, parts: readonly SplitPart[]): Micros =>
  microsFromRaw(Number(total) - Number(splitTotal(parts)));

export const isBalanced = (
  total: Micros,
  parts: readonly SplitPart[],
): boolean => Number(remainder(total, parts)) === 0;

export const usableParts = (parts: readonly SplitPart[]): SplitPart[] =>
  parts.filter((part) => Number(partAmount(part)) > 0);

export const leftoverOf = <
  Form extends { categoryId: string | null; accountId: string | null },
>(
  form: Form,
  part: SplitPart | undefined,
): Form =>
  part
    ? {
        ...form,
        categoryId: part.categoryId ?? form.categoryId,
        accountId: part.accountId ?? form.accountId,
      }
    : form;
