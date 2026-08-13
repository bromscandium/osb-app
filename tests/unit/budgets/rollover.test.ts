import { describe, expect, it } from 'bun:test';

import {
  availableLimit,
  budgetWindow,
  previousWindow,
} from '@/features/budgets/domain/window';

const today = new Date(2026, 7, 12);

describe('the window before this one', () => {
  it('is the month before, for a monthly budget', () => {
    const before = previousWindow('monthly', today);

    expect(before.from.getMonth()).toBe(6);
    expect(before.to.getMonth()).toBe(6);
  });

  it('ends the day this one starts', () => {
    const now = budgetWindow('monthly', today);
    const before = previousWindow('monthly', today);

    expect(before.to.getTime()).toBeLessThan(now.from.getTime());
  });

  it('steps a week back for a weekly budget', () => {
    const now = budgetWindow('weekly', today);
    const before = previousWindow('weekly', today);

    expect(
      Math.round((now.from.getTime() - before.from.getTime()) / 86_400_000),
    ).toBe(7);
  });
});

describe('what is available to spend', () => {
  it('is the plain limit when nothing carries over', () => {
    expect(
      availableLimit({ limit: 500, spentBefore: -100, rollover: false }),
    ).toBe(500);
  });

  it('adds what went unspent last time', () => {
    expect(
      availableLimit({ limit: 500, spentBefore: -300, rollover: true }),
    ).toBe(700);
  });

  it('carries an overspend forward, since a limit that forgives is none', () => {
    expect(
      availableLimit({ limit: 500, spentBefore: -700, rollover: true }),
    ).toBe(300);
  });

  it('stays negative when the overspend swallowed the whole limit', () => {
    expect(
      availableLimit({ limit: 500, spentBefore: -5000, rollover: true }),
    ).toBe(-4000);
  });

  it('doubles an untouched budget', () => {
    expect(availableLimit({ limit: 500, spentBefore: 0, rollover: true })).toBe(
      1000,
    );
  });
});
