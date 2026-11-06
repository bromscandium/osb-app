import { describe, expect, it } from 'bun:test';

import {
  availableLimit,
  budgetWindow,
  previousWindow,
  previousWindowFor,
  windowFor,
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

describe('a budget that runs between two dates', () => {
  const span = {
    period: 'monthly' as const,
    startsOn: '2026-08-01',
    endsOn: '2026-08-20',
  };

  it('covers exactly those dates, whatever the period says', () => {
    const window = windowFor(span, new Date(2026, 7, 12));

    expect(window.from.getDate()).toBe(1);
    expect(window.to.getDate()).toBe(20);
  });

  it('holds still as the days pass, rather than rolling on', () => {
    const early = windowFor(span, new Date(2026, 7, 2));
    const late = windowFor(span, new Date(2026, 8, 30));

    expect(early.from.getTime()).toBe(late.from.getTime());
    expect(early.to.getTime()).toBe(late.to.getTime());
  });

  it('takes the whole last day, not the moment it begins', () => {
    expect(windowFor(span, new Date(2026, 7, 12)).to.getHours()).toBe(23);
  });

  it('repeats by period when no end is set', () => {
    const window = windowFor({ ...span, endsOn: null }, new Date(2026, 7, 12));

    expect(window.from.getMonth()).toBe(7);
    expect(window.to.getDate()).toBe(31);
  });

  it('carries from the stretch just before it, never from itself', () => {
    const now = windowFor(span, new Date(2026, 7, 12));
    const before = previousWindowFor(span, new Date(2026, 7, 12));

    expect(before.to.getTime()).toBeLessThan(now.from.getTime());
    expect(before.to.getDate()).toBe(31);
    expect(before.to.getMonth()).toBe(6);
    expect(before.from.getDate()).toBe(12);
    expect(before.from.getMonth()).toBe(6);
  });
});
