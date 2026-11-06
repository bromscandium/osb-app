import { describe, expect, it } from 'bun:test';

import {
  budgetProgress,
  budgetWindow,
  daysLeft,
  remainingAmount,
  windowContains,
  windowFor,
} from '@/features/budgets/domain/window';

const AUGUST = new Date(2026, 7, 12, 12, 0, 0);

describe('budgetWindow', () => {
  it('covers the calendar month', () => {
    const window = budgetWindow('monthly', AUGUST);

    expect(window.from.getDate()).toBe(1);
    expect(window.from.getMonth()).toBe(7);
    expect(window.to.getDate()).toBe(31);
    expect(window.to.getMonth()).toBe(7);
  });

  it('starts a week on Monday', () => {
    const window = budgetWindow('weekly', AUGUST);

    expect(window.from.getDay()).toBe(1);
    expect(
      Math.round((window.to.getTime() - window.from.getTime()) / 86_400_000),
    ).toBe(7);
  });

  it('covers the quarter the month falls in', () => {
    const window = budgetWindow('quarterly', AUGUST);

    expect(window.from.getMonth()).toBe(6);
    expect(window.to.getMonth()).toBe(8);
  });

  it('covers the calendar year', () => {
    const window = budgetWindow('yearly', AUGUST);

    expect(window.from.getMonth()).toBe(0);
    expect(window.to.getMonth()).toBe(11);
    expect(window.to.getDate()).toBe(31);
  });

  it('includes the last moment of its final day', () => {
    const window = budgetWindow('monthly', AUGUST);
    const lastMoment = new Date(2026, 7, 31, 23, 59, 59, 500);

    expect(windowContains(window, lastMoment.toISOString())).toBe(true);
  });

  it('excludes what falls outside it', () => {
    const window = budgetWindow('monthly', AUGUST);

    expect(windowContains(window, new Date(2026, 6, 31).toISOString())).toBe(
      false,
    );
    expect(windowContains(window, new Date(2026, 8, 1).toISOString())).toBe(
      false,
    );
  });
});

describe('budget arithmetic', () => {
  it('ignores the sign of a spend, since expenses are negative', () => {
    expect(budgetProgress(-500, 1000)).toBe(0.5);
    expect(remainingAmount(-500, 1000)).toBe(500);
  });

  it('reports progress above one when overspent', () => {
    expect(budgetProgress(-1500, 1000)).toBe(1.5);
    expect(remainingAmount(-1500, 1000)).toBe(-500);
  });

  it('does not divide by a budget of nothing', () => {
    expect(budgetProgress(-100, 0)).toBe(0);
  });

  it('never counts days backwards', () => {
    const window = budgetWindow('monthly', AUGUST);

    expect(daysLeft(window, AUGUST)).toBeGreaterThan(0);
    expect(daysLeft(window, new Date(2026, 9, 1))).toBe(0);
  });
});

describe('the edges of a window', () => {
  it('includes its first and its last moment', () => {
    const window = budgetWindow('monthly', AUGUST);

    expect(windowContains(window, window.from.toISOString())).toBe(true);
    expect(windowContains(window, window.to.toISOString())).toBe(true);
  });

  it('counts the days left as whole days, rounding a part day up', () => {
    expect(daysLeft(budgetWindow('monthly', AUGUST), AUGUST)).toBe(20);
  });

  it('reads a custom span from full timestamps by their dates alone', () => {
    const window = windowFor(
      {
        period: 'monthly',
        startsOn: '2026-08-03T10:00:00.000Z',
        endsOn: '2026-08-09T10:00:00.000Z',
      },
      AUGUST,
    );

    expect(window.from).toEqual(new Date(2026, 7, 3));
    expect(window.to).toEqual(new Date(2026, 7, 9, 23, 59, 59, 999));
  });
});
