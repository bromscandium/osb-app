import { describe, expect, it } from 'bun:test';

import {
  aheadOf,
  defaultTiming,
  heldTiming,
  MOST_DAYS,
  nextOccurrence,
} from '@/features/notifications/domain/schedule';

describe('holding a timing in range', () => {
  it('defaults to a day ahead at noon', () => {
    expect(defaultTiming()).toEqual({ days: 1, hour: 12, minute: 0 });
  });

  it('keeps a sensible timing as it is', () => {
    expect(heldTiming({ days: 3, hour: 9, minute: 30 })).toEqual({
      days: 3,
      hour: 9,
      minute: 30,
    });
  });

  it('refuses an impossible hour and minute', () => {
    expect(heldTiming({ days: 0, hour: 40, minute: 99 })).toEqual({
      days: 0,
      hour: 12,
      minute: 0,
    });
  });

  it('will not stretch past the longest gap it offers', () => {
    expect(heldTiming({ days: 900, hour: 8, minute: 0 }).days).toBe(MOST_DAYS);
  });
});

describe('when the next reminder falls', () => {
  const noon = { days: 1, hour: 12, minute: 0 };

  it('is later today when the hour has not passed', () => {
    const from = new Date(2026, 7, 28, 9, 0, 0, 0);

    expect(nextOccurrence(from, noon)).toEqual(new Date(2026, 7, 28, 12, 0));
  });

  it('is tomorrow once it has', () => {
    const from = new Date(2026, 7, 28, 15, 0, 0, 0);

    expect(nextOccurrence(from, noon)).toEqual(new Date(2026, 7, 29, 12, 0));
  });

  it('counts every day of the gap', () => {
    const from = new Date(2026, 7, 28, 9, 0, 0, 0);

    expect(nextOccurrence(from, { ...noon, days: 3 })).toEqual(
      new Date(2026, 7, 31, 12, 0),
    );
  });

  it('waits the whole gap even when the hour is still ahead', () => {
    const from = new Date(2026, 7, 28, 15, 0, 0, 0);

    expect(nextOccurrence(from, { ...noon, days: 7 })).toEqual(
      new Date(2026, 8, 4, 12, 0),
    );
  });
});

describe('aheadOf', () => {
  it('warns the chosen number of days before, at the chosen hour', () => {
    const held = aheadOf('2026-09-10T05:00:00.000Z', {
      days: 3,
      hour: 9,
      minute: 30,
    });

    const when = new Date(held ?? '');

    expect(when.getDate()).toBe(7);
    expect(when.getHours()).toBe(9);
    expect(when.getMinutes()).toBe(30);
  });

  it('says nothing about a date it cannot read', () => {
    expect(aheadOf('not a date', { days: 1, hour: 9, minute: 0 })).toBeNull();
  });
});
