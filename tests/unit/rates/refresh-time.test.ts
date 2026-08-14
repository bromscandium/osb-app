import { describe, expect, it } from 'bun:test';

import {
  ANY_TIME,
  asRefreshTime,
  atTime,
  dueForRates,
  isAnyTime,
  refreshTimeText,
  timeFrom,
} from '@/features/rates/domain/refresh-hour';

describe('asRefreshTime', () => {
  it('reads what it wrote', () => {
    expect(asRefreshTime(refreshTimeText({ hour: 8, minute: 30 }))).toEqual({
      hour: 8,
      minute: 30,
    });
  });

  it('reads a bare hour the way it was written before there were minutes', () => {
    expect(asRefreshTime('8')).toEqual({ hour: 8, minute: 0 });
    expect(asRefreshTime(0)).toEqual({ hour: 0, minute: 0 });
  });

  it('treats nothing, nonsense and an impossible hour as any time', () => {
    expect(isAnyTime(asRefreshTime(null))).toBe(true);
    expect(isAnyTime(asRefreshTime('soon'))).toBe(true);
    expect(isAnyTime(asRefreshTime('-1'))).toBe(true);
    expect(isAnyTime(asRefreshTime('24:00'))).toBe(true);
  });

  it('keeps a minute inside the hour', () => {
    expect(asRefreshTime('8:99').minute).toBe(59);
    expect(asRefreshTime('8:-5').minute).toBe(0);
  });
});

describe('dueForRates', () => {
  const now = new Date(2026, 7, 14, 9, 30);
  const yesterday = new Date(2026, 7, 13, 12, 0).toISOString();
  const earlierToday = new Date(2026, 7, 14, 1, 0).toISOString();

  it('is due when nothing has ever been fetched', () => {
    expect(dueForRates(null, now, ANY_TIME)).toBe(true);
    expect(dueForRates('not a date', now, ANY_TIME)).toBe(true);
  });

  it('is not due twice in one day', () => {
    expect(dueForRates(earlierToday, now, ANY_TIME)).toBe(false);
    expect(dueForRates(earlierToday, now, { hour: 8, minute: 0 })).toBe(false);
  });

  it('waits for the hour when one was chosen', () => {
    expect(dueForRates(yesterday, now, { hour: 8, minute: 0 })).toBe(true);
    expect(dueForRates(yesterday, now, { hour: 10, minute: 0 })).toBe(false);
  });

  it('respects the minute, not just the hour', () => {
    expect(dueForRates(yesterday, now, { hour: 9, minute: 15 })).toBe(true);
    expect(dueForRates(yesterday, now, { hour: 9, minute: 45 })).toBe(false);
  });

  it('comes due at any hour when none was chosen', () => {
    expect(dueForRates(yesterday, now, ANY_TIME)).toBe(true);
  });
});

describe('the picker round trip', () => {
  it('gives the picker a moment and reads the same time back', () => {
    const chosen = { hour: 21, minute: 45 };

    expect(timeFrom(atTime(chosen).toISOString())).toEqual(chosen);
  });

  it('shows midnight for any time rather than an impossible hour', () => {
    expect(atTime(ANY_TIME).getHours()).toBe(0);
  });

  it('reads a stamp that is not one as any time', () => {
    expect(isAnyTime(timeFrom('nope'))).toBe(true);
  });
});
