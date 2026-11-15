import { describe, expect, it } from 'bun:test';

import { readBudgets } from '@/features/budgets/domain/state';
import type {
  BudgetRecord,
  SpendingRow,
} from '@/features/budgets/domain/state';
import { fromMicros, toMicros } from '@/lib/money';

const today = new Date(2026, 7, 12, 12);

const budget = (overrides: Partial<BudgetRecord> = {}): BudgetRecord => ({
  id: 'food',
  categoryId: 'groceries',
  accountId: null,
  amount: Number(toMicros(500)),
  currency: 'EUR',
  period: 'monthly',
  startsOn: '2026-08-01',
  endsOn: null,
  rollover: false,
  ...overrides,
});

const row = (overrides: Partial<SpendingRow> = {}): SpendingRow => ({
  type: 'expense',
  categoryId: 'groceries',
  accountId: 'account-1',
  occurredAt: new Date(2026, 7, 10, 12).toISOString(),
  amount: Number(toMicros(-100)),
  currency: 'EUR',
  fxRate: 1,
  ...overrides,
});

const read = (budgets: BudgetRecord[], rows: SpendingRow[]) =>
  readBudgets(budgets, rows, {
    names: () => 'Food',
    baseCurrency: 'EUR',
    rateTo: () => 1,
    today,
  });

describe('reading a budget', () => {
  it('counts every expense category when it has none', () => {
    const [reading] = read(
      [budget({ categoryId: null })],
      [row(), row({ categoryId: 'rent', amount: Number(toMicros(-900)) })],
    );

    expect(fromMicros(reading?.spent ?? toMicros(0))).toBe(-1000);
  });

  it('counts only its own category', () => {
    const [reading] = read(
      [budget()],
      [row(), row({ categoryId: 'rent', amount: Number(toMicros(-900)) })],
    );

    expect(fromMicros(reading?.spent ?? toMicros(0))).toBe(-100);
  });

  it('counts only its own account when it names one', () => {
    const [reading] = read(
      [budget({ accountId: 'account-1' })],
      [row(), row({ accountId: 'account-2' })],
    );

    expect(fromMicros(reading?.spent ?? toMicros(0))).toBe(-100);
  });

  it('leaves income and transfers out', () => {
    const [reading] = read(
      [budget()],
      [row({ type: 'income', amount: Number(toMicros(900)) }), row()],
    );

    expect(fromMicros(reading?.spent ?? toMicros(0))).toBe(-100);
  });

  it('converts a foreign row before adding it', () => {
    const [reading] = read(
      [budget()],
      [row({ currency: 'UAH', amount: Number(toMicros(-4850)), fxRate: 0.02 })],
    );

    expect(fromMicros(reading?.spent ?? toMicros(0))).toBeCloseTo(-97, 0);
  });

  it('ignores what falls outside the window', () => {
    const [reading] = read(
      [budget()],
      [row({ occurredAt: new Date(2026, 5, 10).toISOString() })],
    );

    expect(fromMicros(reading?.spent ?? toMicros(0))).toBe(0);
  });

  it('says how many days the window has left', () => {
    const [reading] = read([budget()], []);

    expect(reading?.daysLeft).toBe(20);
  });

  it('holds a fixed span still instead of rolling it forward', () => {
    const [reading] = read(
      [budget({ startsOn: '2026-08-01', endsOn: '2026-08-05' })],
      [row({ occurredAt: new Date(2026, 7, 3, 12).toISOString() })],
    );

    expect(fromMicros(reading?.spent ?? toMicros(0))).toBe(-100);
    expect(reading?.daysLeft).toBe(0);
  });
});
