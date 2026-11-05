import { describe, expect, it } from 'bun:test';

import { formatDate } from '@/lib/time/display';
import { normaliseToIso, parseFlexibleDate } from '@/lib/time/parse';

const at = new Date(Date.UTC(2026, 2, 5, 12));
const inUtc = { timeZone: 'UTC', clock: 'system' } as const;

describe('chosen date order', () => {
  it.each([
    ['en-US', 'dmy', '05/03/2026'],
    ['en-US', 'mdy', '03/05/2026'],
    ['en-US', 'ymd', '2026/03/05'],
    ['uk', 'dmy', '05.03.2026'],
    ['uk', 'mdy', '03.05.2026'],
    ['uk', 'ymd', '2026.03.05'],
  ] as const)('%s %s is %s', (locale, dateFormat, expected) => {
    expect(formatDate(at, locale, { ...inUtc, dateFormat })).toBe(expected);
  });

  it('reads the day in the chosen zone', () => {
    const late = new Date(Date.UTC(2026, 2, 5, 23));
    expect(
      formatDate(late, 'uk', {
        timeZone: 'Asia/Tokyo',
        clock: 'system',
        dateFormat: 'dmy',
      }),
    ).toBe('06.03.2026');
  });
});

describe('out-of-range fields', () => {
  it.each([
    '2026-13-01 10:00:00',
    '2026-02-30 10:00:00',
    '2026-04-31T00:00:00',
    '2026-01-01 24:00:00',
    '2026-01-01 10:60:00',
    '2026-01-01 10:00:60',
    '2026-00-10 10:00:00',
  ])('%s is rejected', (input) => {
    expect(parseFlexibleDate(input)).toBeNull();
  });

  it('keeps a leap day', () => {
    expect(parseFlexibleDate('2024-02-29 10:00:00')).not.toBeNull();
  });

  it('keeps a two-digit-era year as written', () => {
    expect(parseFlexibleDate('0099-01-01 00:00:00')?.getFullYear()).toBe(99);
  });

  it('still normalises a valid zoneless time', () => {
    expect(normaliseToIso('2026-03-05T10:20:30.5')).toBe(
      new Date(2026, 2, 5, 10, 20, 30, 500).toISOString(),
    );
  });
});
