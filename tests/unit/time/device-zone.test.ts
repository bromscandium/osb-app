import { afterAll, beforeAll, describe, expect, it } from 'bun:test';

import { normaliseToIso, parseFlexibleDate, todayIso } from '@/lib/time';
import {
  deviceTimeZone,
  formatDate,
  formatTime,
  zoneClock,
} from '@/lib/time/display';

const original = process.env.TZ;

beforeAll(() => {
  process.env.TZ = 'Asia/Kathmandu';
});

afterAll(() => {
  if (original === undefined) delete process.env.TZ;
  else process.env.TZ = original;
});

describe('a zoneless timestamp on a device in Kathmandu', () => {
  it('reads as Kathmandu time and lands in UTC', () => {
    expect(normaliseToIso('2026-08-03 16:47:55')).toBe(
      '2026-08-03T11:02:55.000Z',
    );
    expect(normaliseToIso('2026-08-03T16:47:55.312')).toBe(
      '2026-08-03T11:02:55.312Z',
    );
  });

  it('pads a short millisecond fragment', () => {
    expect(normaliseToIso('2026-08-03 16:47:55.5')).toBe(
      '2026-08-03T11:02:55.500Z',
    );
  });

  it('ignores surrounding whitespace', () => {
    expect(normaliseToIso('  2026-01-01 00:00:00\n')).toBe(
      '2025-12-31T18:15:00.000Z',
    );
  });

  it('keeps a timestamp that carries its own zone', () => {
    expect(normaliseToIso('2026-08-03T16:47:55Z')).toBe(
      '2026-08-03T16:47:55.000Z',
    );
  });

  it('rejects junk around a timestamp', () => {
    expect(parseFlexibleDate('x2026-08-03 16:47:55')).toBeNull();
    expect(parseFlexibleDate('2026-08-03 16:47:55x')).toBeNull();
    expect(parseFlexibleDate('2026-08-03x16:47:55')).toBeNull();
    expect(parseFlexibleDate('2026-08-03 16:47:55.')).toBeNull();
  });
});

describe('the device zone', () => {
  it('is the zone the device runs in', () => {
    expect(deviceTimeZone()).toBe('Asia/Kathmandu');
  });

  it('is used when the system zone is chosen', () => {
    const at = new Date('2026-03-05T17:05:00.000Z');
    const system = { clock: 'h24', timeZone: 'system' } as const;

    expect(formatTime(at, 'en-US', system)).toBe('22:50');
    expect(
      formatDate(new Date('2026-03-05T20:00:00.000Z'), 'en-US', system),
    ).toBe('Mar 6, 2026');
  });
});

describe('today', () => {
  it('is the device calendar day, not the UTC one', () => {
    expect(todayIso(new Date('2026-03-05T20:00:00.000Z'))).toBe('2026-03-06');
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('the clock of the system zone', () => {
  it('reads the device hour', () => {
    expect(
      zoneClock('system', 'en-US', new Date('2026-03-05T17:05:00.000Z'), 'h24'),
    ).toBe('22:50');
  });
});
