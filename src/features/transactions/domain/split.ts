import { microsFromRaw, toMicros, type Micros } from '@/lib/money';

export interface SplitPart {
  key: string;
  categoryId: string | null;
  accountId: string | null;
  amount: string;
  note: string;
}

export const emptyPart = (key: string): SplitPart => ({
  key,
  categoryId: null,
  accountId: null,
  amount: '',
  note: '',
});

export const partAmount = (part: SplitPart): Micros => {
  const parsed = Number(part.amount.replace(',', '.'));

  return Number.isFinite(parsed) ? toMicros(Math.abs(parsed)) : toMicros(0);
};

export const splitTotal = (parts: readonly SplitPart[]): Micros =>
  microsFromRaw(
    parts.reduce((total, part) => total + Number(partAmount(part)), 0),
  );

export const remainder = (total: Micros, parts: readonly SplitPart[]): Micros =>
  microsFromRaw(Math.abs(Number(total)) - Number(splitTotal(parts)));

export const isBalanced = (
  total: Micros,
  parts: readonly SplitPart[],
): boolean => Number(remainder(total, parts)) === 0;

export const usableParts = (parts: readonly SplitPart[]): SplitPart[] =>
  parts.filter((part) => Number(partAmount(part)) > 0);
