import { describe, expect, it } from 'bun:test';

import {
  MOST_DAYS,
  nextOccurrence,
  defaultTiming,
  readSchedule,
  timingOf,
  withTiming,
} from '@/features/notifications/domain/schedule';

describe('reading a stored schedule', () => {
  it('falls back to a daily reminder at noon', () => {
    expect(timingOf(readSchedule(null), 'draftsWaiting')).toEqual(
      defaultTiming(),
    );
  });

  it('ignores anything that is not a schedule', () => {
    expect(readSchedule('not json')).toEqual({});
    expect(readSchedule('[]')).toEqual({});
  });

  it('keeps what was written', () => {
    const stored = JSON.stringify(
      withTiming({}, 'draftsWaiting', { days: 3, hour: 9, minute: 30 }),
    );

    expect(timingOf(readSchedule(stored), 'draftsWaiting')).toEqual({
      days: 3,
      hour: 9,
      minute: 30,
    });
  });

  it('refuses a gap of no days and an impossible hour', () => {
    const held = withTiming({}, 'draftsWaiting', {
      days: 0,
      hour: 40,
      minute: 99,
    });

    expect(held.draftsWaiting).toEqual({ days: 1, hour: 12, minute: 0 });
  });

  it('will not stretch past the longest gap it offers', () => {
    const held = withTiming({}, 'draftsWaiting', {
      days: 900,
      hour: 8,
      minute: 0,
    });

    expect(held.draftsWaiting?.days).toBe(MOST_DAYS);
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

  it('counts the whole gap, not one day of it', () => {
    const from = new Date(2026, 7, 28, 9, 0, 0, 0);

    expect(nextOccurrence(from, { ...noon, days: 3 })).toEqual(
      new Date(2026, 7, 30, 12, 0),
    );
  });
});
