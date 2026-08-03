import { describe, expect, it } from 'bun:test';

import { normaliseToIso, parseFlexibleDate, toIsoUtc } from '@/lib/time';

describe('parseFlexibleDate', () => {
  it('accepts a zoneless timestamp with milliseconds', () => {
    const parsed = parseFlexibleDate('2026-08-03 16:47:55.312');
    expect(parsed).not.toBeNull();
    expect(parsed?.getFullYear()).toBe(2026);
    expect(parsed?.getMonth()).toBe(7);
    expect(parsed?.getDate()).toBe(3);
    expect(parsed?.getHours()).toBe(16);
    expect(parsed?.getMinutes()).toBe(47);
    expect(parsed?.getSeconds()).toBe(55);
    expect(parsed?.getMilliseconds()).toBe(312);
  });

  it('accepts the same timestamp without milliseconds', () => {
    const parsed = parseFlexibleDate('2026-08-03 16:47:55');
    expect(parsed?.getMilliseconds()).toBe(0);
  });

  it('treats a zoneless timestamp as device-local, not UTC', () => {
    const parsed = parseFlexibleDate('2026-08-03 00:00:00');
    expect(parsed?.getHours()).toBe(0);
  });

  it('pads short millisecond fragments', () => {
    expect(parseFlexibleDate('2026-08-03 10:00:00.5')?.getMilliseconds()).toBe(
      500,
    );
    expect(parseFlexibleDate('2026-08-03 10:00:00.05')?.getMilliseconds()).toBe(
      50,
    );
  });

  it('accepts an ISO string with a zone', () => {
    const parsed = parseFlexibleDate('2026-08-03T16:47:55.312Z');
    expect(parsed?.toISOString()).toBe('2026-08-03T16:47:55.312Z');
  });

  it('returns null instead of an Invalid Date', () => {
    expect(parseFlexibleDate('not a date')).toBeNull();
    expect(parseFlexibleDate('')).toBeNull();
  });
});

describe('normaliseToIso', () => {
  it('produces a UTC ISO string', () => {
    const iso = normaliseToIso('2026-08-03 16:47:55.312');
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it('round-trips a value it produced', () => {
    const iso = normaliseToIso('2026-08-03 16:47:55.312');
    expect(iso).not.toBeNull();
    expect(normaliseToIso(iso as string)).toBe(iso as string);
  });

  it('returns null for unparseable input', () => {
    expect(normaliseToIso('31/12/2026')).toBeNull();
  });
});

describe('toIsoUtc', () => {
  it('formats a Date as an ISO UTC string', () => {
    expect(toIsoUtc(new Date(Date.UTC(2026, 0, 2, 3, 4, 5, 6)))).toBe(
      '2026-01-02T03:04:05.006Z',
    );
  });
});
