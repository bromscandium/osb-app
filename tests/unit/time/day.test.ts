import { describe, expect, it } from 'bun:test';

import { dayKey } from '@/features/transactions/domain/grouping';
import { dayOf, localDay } from '@/lib/time';

describe('the day a transaction belongs to', () => {
  it('is the day it reads as on the device, not the day it is in UTC', () => {
    const late = new Date(2026, 6, 31, 0, 30);

    expect(dayOf(late.toISOString())).toBe('2026-07-31');
  });

  it('is the same day for the list and the calendar', () => {
    const late = new Date(2026, 6, 31, 1, 15).toISOString();

    expect(dayKey(late)).toBe(dayOf(late));
  });

  it('pads a single digit month and day', () => {
    expect(localDay(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('reads a plain date as that date', () => {
    expect(dayOf(new Date(2026, 7, 30, 12, 0).toISOString())).toBe(
      '2026-08-30',
    );
  });
});
