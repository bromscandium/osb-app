import { microsFromRaw, type Micros } from '@/lib/money';

export interface SnapshotRow {
  type: string;
  amount: number;
  occurredAt: string;
}

export interface WidgetSnapshot {
  balance: Micros;
  spentToday: Micros;
  spentThisMonth: Micros;
  currency: string;
}

const sameDay = (iso: string, today: Date): boolean =>
  new Date(iso).toDateString() === today.toDateString();

const sameMonth = (iso: string, today: Date): boolean => {
  const at = new Date(iso);

  return (
    at.getFullYear() === today.getFullYear() &&
    at.getMonth() === today.getMonth()
  );
};

/**
 * What the home screen needs and nothing else. Kept pure so the widget and the
 * app cannot disagree about what a day's spending is.
 */
export const buildSnapshot = (
  balance: number,
  rows: readonly SnapshotRow[],
  currency: string,
  today = new Date(),
): WidgetSnapshot => {
  const spending = rows.filter((row) => row.type === 'expense');

  const sum = (matching: readonly SnapshotRow[]): number =>
    matching.reduce((total, row) => total + Math.abs(row.amount), 0);

  return {
    balance: microsFromRaw(balance),
    spentToday: microsFromRaw(
      sum(spending.filter((row) => sameDay(row.occurredAt, today))),
    ),
    spentThisMonth: microsFromRaw(
      sum(spending.filter((row) => sameMonth(row.occurredAt, today))),
    ),
    currency,
  };
};
