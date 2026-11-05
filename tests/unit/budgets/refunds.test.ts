import { describe, expect, it } from 'bun:test';

import { stageOf } from '@/features/budgets/domain/alerts';
import {
  availableLimit,
  budgetProgress,
  remainingAmount,
} from '@/features/budgets/domain/window';

describe('a budget whose refunds outweigh its spending', () => {
  it('shows nothing used', () => {
    expect(budgetProgress(50, 1000)).toBe(0);
    expect(remainingAmount(50, 1000)).toBe(1000);
  });

  it('still counts real spending', () => {
    expect(budgetProgress(-250, 1000)).toBe(0.25);
    expect(remainingAmount(-250, 1000)).toBe(750);
  });

  it('carries no spending into the next window', () => {
    expect(
      availableLimit({ limit: 1000, spentBefore: 50, rollover: true }),
    ).toBe(2000);
  });

  it('raises no alert', () => {
    const state = { spent: 900, limit: 1000 } as Parameters<typeof stageOf>[0];
    expect(stageOf(state)).toBe('none');
  });
});
