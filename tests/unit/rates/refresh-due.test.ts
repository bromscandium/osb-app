import { describe, expect, it } from 'bun:test';

import { dueForRates } from '@/features/rates/domain/refresh-due';

describe('dueForRates', () => {
  const now = new Date(2026, 7, 14, 9, 30);
  const yesterday = new Date(2026, 7, 13, 12, 0).toISOString();
  const earlierToday = new Date(2026, 7, 14, 1, 0).toISOString();

  it('is due when nothing has ever been fetched', () => {
    expect(dueForRates(null, now)).toBe(true);
    expect(dueForRates('not a date', now)).toBe(true);
  });

  it('is not due twice in one day', () => {
    expect(dueForRates(earlierToday, now)).toBe(false);
  });

  it('is due once the day has turned', () => {
    expect(dueForRates(yesterday, now)).toBe(true);
  });

  it('is due when the last fetch is in another month or year', () => {
    expect(dueForRates(new Date(2026, 6, 14, 9, 30).toISOString(), now)).toBe(
      true,
    );
    expect(dueForRates(new Date(2025, 7, 14, 9, 30).toISOString(), now)).toBe(
      true,
    );
  });
});
