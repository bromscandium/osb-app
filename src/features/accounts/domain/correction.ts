import { evaluate } from '@/lib/money/evaluate';

export interface CorrectionDraft {
  id: string | null;
  accountId: string;
  currency: string;
  target: string;
  delta: string;
}

const ROUNDING = 100;

const rounded = (value: number): number =>
  Math.round(value * ROUNDING) / ROUNDING;

export const amountOf = (written: string): number | null => {
  const trimmed = written.trim();
  if (trimmed.length === 0) return null;

  const value = evaluate(trimmed);

  return value === null || !Number.isFinite(value) ? null : value;
};

export const written = (value: number): string => String(rounded(value));

export const deltaFor = (target: string, base: number): string | null => {
  const wanted = amountOf(target);

  return wanted === null ? null : written(wanted - base);
};

export const targetFor = (delta: string, base: number): string | null => {
  const moved = amountOf(delta);

  return moved === null ? null : written(base + moved);
};

export const correctionDraft = (
  accountId: string,
  currency: string,
  balance: number,
): CorrectionDraft => ({
  id: null,
  accountId,
  currency,
  target: written(balance),
  delta: '',
});

export const isWorthWriting = (draft: CorrectionDraft): boolean => {
  const moved = amountOf(draft.delta);

  return moved !== null && rounded(moved) !== 0;
};
