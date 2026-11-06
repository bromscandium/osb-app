import { afterEach, describe, expect, it, spyOn } from 'bun:test';

import {
  availableTimeZones,
  deviceTimeZone,
  formatDate,
} from '@/lib/time/display';
import { nowIso, parseFlexibleDate } from '@/lib/time/parse';

const AT = new Date('2026-03-05T12:00:00.000Z');
const UTC = { clock: 'system', timeZone: 'UTC' } as const;

const stubZone = (make: () => Intl.DateTimeFormat) =>
  spyOn(Intl, 'DateTimeFormat').mockImplementation(
    make as unknown as Intl.DateTimeFormatConstructor,
  );

let restore: (() => void) | null = null;

afterEach(() => {
  restore?.();
  restore = null;
});

describe('the device zone when Intl misbehaves', () => {
  it('falls back to UTC when the formatter throws', () => {
    const spy = stubZone(() => {
      throw new RangeError('no zone');
    });
    restore = () => spy.mockRestore();
    expect(deviceTimeZone()).toBe('UTC');
  });

  it('lists an unknown device zone first', () => {
    const spy = stubZone(
      () =>
        ({
          resolvedOptions: () => ({ timeZone: 'Mars/Olympus' }),
        }) as unknown as Intl.DateTimeFormat,
    );
    restore = () => spy.mockRestore();
    expect(availableTimeZones()[0]).toBe('Mars/Olympus');
  });
});

describe('the separator a numeric date borrows from the locale', () => {
  it('trims the spaces around a Korean dot', () => {
    expect(formatDate(AT, 'ko', { ...UTC, dateFormat: 'dmy' })).toBe(
      '05.03.2026',
    );
  });

  it('keeps a separator longer than one character', () => {
    expect(formatDate(AT, 'ar-MA', { ...UTC, dateFormat: 'ymd' })).toBe(
      '2026‏/03‏/05',
    );
  });

  it('falls back to a dot when the locale writes no Latin digits', () => {
    expect(formatDate(AT, 'ar-EG', { ...UTC, dateFormat: 'mdy' })).toBe(
      '03.05.2026',
    );
  });
});

describe('a zoneless timestamp that names no real day', () => {
  it('is refused even with milliseconds', () => {
    expect(parseFlexibleDate('2026-02-30T10:00:00.123')).toBeNull();
  });

  it('is refused after surrounding whitespace is trimmed', () => {
    expect(parseFlexibleDate('\t2026-02-30 10:00:00.5')).toBeNull();
  });
});

describe('nowIso', () => {
  it('is the present moment as a UTC timestamp', () => {
    const before = Date.now();
    const now = nowIso();

    expect(now).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(Date.parse(now)).toBeGreaterThanOrEqual(before);
    expect(Date.parse(now)).toBeLessThanOrEqual(Date.now());
  });
});
