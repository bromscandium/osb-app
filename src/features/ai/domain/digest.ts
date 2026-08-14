import { fromMicros, microsFromRaw } from '@/lib/money';
import type { LedgerDigest, MatchedRow, SpendRow } from './answer';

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
  question?: string;
}

const SHORTEST_WORD = 3;
const MOST_EXAMPLES = 12;

export const wordsOf = (question: string): string[] => [
  ...new Set(
    question
      .toLocaleLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => word.length >= SHORTEST_WORD),
  ),
];

const haystack = (row: DigestRow, unnamed: string): string =>
  [row.payeeName, row.categoryName, row.note, unnamed]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase();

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
  const asked = wordsOf(settings.question ?? '');
  const matched: MatchedRow[] = [];
  let matchedTotal = 0;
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

    if (asked.length > 0) {
      const text = haystack(row, settings.unnamed);

      if (asked.some((word) => text.includes(word))) {
        matchedTotal += Math.abs(value);
        matched.push({
          name: row.payeeName ?? row.categoryName ?? row.note ?? name,
          total: Math.abs(value),
          occurredAt: row.occurredAt.slice(0, 10),
        });
      }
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
    matched: {
      words: asked,
      count: matched.length,
      total: matchedTotal,
      rows: matched.sort((a, b) => b.total - a.total).slice(0, MOST_EXAMPLES),
    },
  };
};
