import { evaluate } from '@/lib/money/evaluate';

export interface CorrectionDraft {
  id: string | null;
  accountId: string;
  currency: string;
  opening: string;
  counted: boolean;
  target: string;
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

export const correctionDraft = (
  accountId: string,
  currency: string,
  opening: number,
  movement: number,
): CorrectionDraft => ({
  id: null,
  accountId,
  currency,
  opening: written(opening),
  target: written(opening + movement),
  counted: true,
});

export const targetForOpening = (
  opening: string,
  movement: number,
): string | null => {
  const held = amountOf(opening);

  return held === null ? null : written(held + movement);
};

export const openingMoved = (
  draft: CorrectionDraft,
  opening: number,
): number | null => {
  const wanted = amountOf(draft.opening);

  return wanted === null || rounded(wanted) === rounded(opening)
    ? null
    : rounded(wanted);
};

export const deltaOf = (
  draft: CorrectionDraft,
  movement: number,
): number | null => {
  const wanted = amountOf(draft.target);
  const held = amountOf(draft.opening);

  if (wanted === null || held === null) return null;

  const moved = rounded(wanted - held - movement);

  return moved === 0 ? null : moved;
};

export const isWorthWriting = (
  draft: CorrectionDraft,
  opening: number,
  movement: number,
  counted = true,
): boolean =>
  openingMoved(draft, opening) !== null ||
  deltaOf(draft, movement) !== null ||
  (draft.id !== null && draft.counted !== counted);
