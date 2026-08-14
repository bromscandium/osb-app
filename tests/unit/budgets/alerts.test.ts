import { describe, expect, it } from 'bun:test';

import {
  freshAlerts,
  stageOf,
  stagesOf,
  type BudgetState,
} from '@/features/budgets/domain/alerts';
import { toMicros } from '@/lib/money';

const budget = (overrides: Partial<BudgetState> = {}): BudgetState => ({
  id: 'food',
  name: 'Food',
  limit: Number(toMicros(500)),
  spent: toMicros(-100),
  ...overrides,
});

describe('a budget stage', () => {
  it('is quiet well below the limit', () => {
    expect(stageOf(budget())).toBe('none');
  });

  it('warns once nine tenths are gone', () => {
    expect(stageOf(budget({ spent: toMicros(-450) }))).toBe('near');
  });

  it('calls it over at the limit exactly', () => {
    expect(stageOf(budget({ spent: toMicros(-500) }))).toBe('over');
  });

  it('reads spending by size, since it is stored negative', () => {
    expect(stageOf(budget({ spent: toMicros(-600) }))).toBe('over');
  });

  it('says nothing about a budget of nothing that nothing was spent on', () => {
    expect(stageOf(budget({ limit: 0, spent: toMicros(0) }))).toBe('none');
  });

  it('calls a budget swallowed by last period over, not quiet', () => {
    expect(stageOf(budget({ limit: -4000, spent: toMicros(-10) }))).toBe(
      'over',
    );
  });
});

describe('what is worth announcing', () => {
  it('announces a limit the moment it is crossed', () => {
    const alerts = freshAlerts([budget({ spent: toMicros(-600) })], {});

    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.stage).toBe('over');
  });

  it('stays quiet about what it has already said', () => {
    const states = [budget({ spent: toMicros(-600) })];

    expect(freshAlerts(states, stagesOf(states))).toEqual([]);
  });

  it('speaks again when a warning becomes a breach', () => {
    const near = [budget({ spent: toMicros(-450) })];
    const over = [budget({ spent: toMicros(-600) })];

    expect(freshAlerts(over, stagesOf(near))[0]?.stage).toBe('over');
  });

  it('lets a budget cross again after falling back under', () => {
    const over = [budget({ spent: toMicros(-600) })];

    expect(freshAlerts(over, { food: 'none' })).toHaveLength(1);
  });

  it('says nothing about budgets still in hand', () => {
    expect(freshAlerts([budget()], {})).toEqual([]);
  });

  it('carries how far past the limit it went', () => {
    const alerts = freshAlerts([budget({ spent: toMicros(-750) })], {});

    expect(alerts[0]?.share).toBeCloseTo(1.5, 5);
  });
});
