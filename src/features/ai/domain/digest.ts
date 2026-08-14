import { fromMicros, microsFromRaw } from '@/lib/money';
import type { LedgerDigest, SpendRow } from './answer';

export interface DigestRow {
  type: string;
  amount: number;
  fxRate: number;
  occurredAt: string;
  categoryName: string | null;
  payeeName: string | null;
  note: string | null;
}

export interface DigestSettings {
  from: string;
  to: string;
  baseCurrency: string;
  unnamed: string;
}

const inBase = (row: DigestRow): number =>
  fromMicros(microsFromRaw(Math.round(row.amount * row.fxRate)));

const within = (row: DigestRow, settings: DigestSettings): boolean =>
  row.occurredAt >= settings.from && row.occurredAt <= settings.to;

export const buildDigest = (
  rows: readonly DigestRow[],
  settings: DigestSettings,
): LedgerDigest => {
  const spent = new Map<string, number>();
  const paid = new Map<string, number>();
  let income = 0;
  let expense = 0;

  for (const row of rows) {
    if (!within(row, settings)) continue;
    if (row.type !== 'expense' && row.type !== 'income') continue;

    const value = inBase(row);

    if (row.type === 'income') {
      income += value;
      continue;
    }

    expense += Math.abs(value);

    const name = row.categoryName ?? settings.unnamed;
    spent.set(name, (spent.get(name) ?? 0) + Math.abs(value));

    const who = row.payeeName ?? row.note;
    if (who && who.trim().length > 0) {
      const trimmed = who.trim();
      paid.set(trimmed, (paid.get(trimmed) ?? 0) + Math.abs(value));
    }
  }

  const ranked = (totals: Map<string, number>): SpendRow[] =>
    [...totals]
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);

  return {
    from: settings.from,
    to: settings.to,
    baseCurrency: settings.baseCurrency,
    income,
    expense,
    byCategory: ranked(spent),
    byPayee: ranked(paid),
  };
};
