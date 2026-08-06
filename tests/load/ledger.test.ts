import { describe, expect, it } from 'bun:test';

import { summariseByDay } from '@/features/calendar/domain/summary';
import {
  applyFilter,
  emptyFilter,
  type SearchableRow,
} from '@/features/transactions/domain/filter';
import { buildSnapshot } from '@/features/widgets/domain/snapshot';
import { formatMoney, microsFromRaw } from '@/lib/money';
import { searchableRow } from '../fixtures/transactions';

const LEDGER = 20_000;
const BUDGET_MS = 400;

const DAY = 24 * 60 * 60 * 1000;
const EPOCH = Date.parse('2024-01-01T09:00:00.000Z');

const ledger = (size: number): SearchableRow[] =>
  searchableRow.buildList(size).map((row, index) => ({
    ...row,
    occurredAt: new Date(EPOCH + index * (DAY / 8)).toISOString(),
    amount: microsFromRaw(-((index % 400) + 1) * 1_000_000),
    payeeName: `Payee ${index % 250}`,
    categoryName: `Category ${index % 40}`,
    accountId: `account-${index % 6}`,
  }));

const elapsed = (work: () => unknown): number => {
  const started = performance.now();
  work();

  return performance.now() - started;
};

describe('a ledger the size of a real one', () => {
  const rows = ledger(LEDGER);

  it('builds the fixture without collapsing into one day', () => {
    expect(rows).toHaveLength(LEDGER);
    expect(
      new Set(rows.map((row) => row.occurredAt.slice(0, 10))).size,
    ).toBeGreaterThan(1000);
  });

  it('filters an unfiltered list in one pass', () => {
    expect(elapsed(() => applyFilter(rows, emptyFilter()))).toBeLessThan(
      BUDGET_MS,
    );
  });

  it('searches every text field without falling over', () => {
    const filter = { ...emptyFilter(), query: 'payee 17' };

    expect(applyFilter(rows, filter).length).toBeGreaterThan(0);
    expect(elapsed(() => applyFilter(rows, filter))).toBeLessThan(BUDGET_MS);
  });

  it('summarises by day in one pass', () => {
    expect(elapsed(() => summariseByDay(rows))).toBeLessThan(BUDGET_MS);
  });

  it('builds a widget snapshot without reading the whole ledger twice', () => {
    expect(elapsed(() => buildSnapshot(0, rows, 'UAH'))).toBeLessThan(
      BUDGET_MS,
    );
  });

  it('formats a column of amounts from a cached formatter', () => {
    const cost = elapsed(() => {
      for (const row of rows)
        formatMoney(microsFromRaw(row.amount), 'UAH', { locale: 'en' });
    });

    expect(cost).toBeLessThan(BUDGET_MS);
  });
});
