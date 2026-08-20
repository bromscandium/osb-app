import { toMicros } from '@/lib/money';

export const TWIN_WINDOW_MS = 7_200_000;

export interface Movement {
  amount: number;
  currency: string;
  direction: 'expense' | 'income';
  occurredAt: string;
}

export interface SyncedRow {
  id: string;
  amount: number;
  currency: string;
  occurredAt: string;
}

const apart = (one: number, other: number): number => Math.abs(one - other);

export const sameMovement = (
  notice: Movement,
  row: SyncedRow,
  windowMs = TWIN_WINDOW_MS,
): boolean => {
  if (row.currency !== notice.currency) return false;

  const signed = toMicros(
    notice.direction === 'expense' ? -notice.amount : notice.amount,
  );

  if (row.amount !== signed) return false;

  const when = Date.parse(row.occurredAt);
  const seen = Date.parse(notice.occurredAt);

  if (!Number.isFinite(when) || !Number.isFinite(seen)) return false;

  return apart(when, seen) <= windowMs;
};

export const twinOf = (
  notice: Movement,
  rows: readonly SyncedRow[],
  windowMs = TWIN_WINDOW_MS,
): SyncedRow | null =>
  rows.find((row) => sameMovement(notice, row, windowMs)) ?? null;
