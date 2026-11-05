import { describe, expect, it } from 'bun:test';

import { usesTwelve } from '@/lib/time/clock';
import {
  formatDate,
  formatTime,
  timeOptions,
  zoneClock,
} from '@/lib/time/display';

const AT = new Date('2026-03-05T17:05:00.000Z');

describe('a time shown in a chosen zone', () => {
  it('follows a 24-hour choice', () => {
    expect(formatTime(AT, 'en-US', { clock: 'h24', timeZone: 'UTC' })).toBe(
      '17:05',
    );
  });

  it('follows a 12-hour choice', () => {
    expect(formatTime(AT, 'en-GB', { clock: 'h12', timeZone: 'UTC' })).toMatch(
      /^05:05\s?pm$/i,
    );
  });

  it('follows the locale when the clock is left to the system', () => {
    expect(timeOptions({ clock: 'system', timeZone: 'UTC' }).hour12).toBe(
      undefined,
    );
    expect(timeOptions({ clock: 'h12', timeZone: 'UTC' }).hour12).toBe(true);
    expect(timeOptions({ clock: 'h24', timeZone: 'UTC' }).hour12).toBe(false);
  });

  it('moves with the zone', () => {
    expect(
      formatTime(AT, 'en-US', { clock: 'h24', timeZone: 'Asia/Tokyo' }),
    ).toBe('02:05');
  });
});

describe('a date shown in a chosen format', () => {
  const at = new Date('2026-03-05T12:00:00.000Z');
  const show = (dateFormat?: 'system' | 'dmy' | 'mdy' | 'ymd' | 'long') =>
    formatDate(at, 'en-US', { clock: 'h24', timeZone: 'UTC', dateFormat });

  it('uses the medium style by default', () => {
    expect(show()).toBe('Mar 5, 2026');
    expect(show('system')).toBe('Mar 5, 2026');
  });

  it('pads day and month in the numeric formats', () => {
    expect(show('dmy')).toBe('05/03/2026');
    expect(show('mdy')).toBe('03/05/2026');
    expect(show('ymd')).toBe('2026/03/05');
  });

  it('spells the weekday in the long format', () => {
    expect(show('long')).toBe('Thursday, March 5, 2026');
  });

  it('moves the day with the zone', () => {
    expect(
      formatDate(new Date('2026-03-05T20:00:00.000Z'), 'en-US', {
        clock: 'h24',
        timeZone: 'Asia/Tokyo',
      }),
    ).toBe('Mar 6, 2026');
  });
});

describe('the clock of another zone', () => {
  it('reads the hour there', () => {
    expect(zoneClock('Asia/Tokyo', 'en-US', AT, 'h24')).toBe('02:05');
    expect(zoneClock('UTC', 'en-US', AT, 'h12')).toBe('05:05 PM');
  });

  it('is null for a zone that does not exist', () => {
    expect(zoneClock('Mars/Olympus', 'en-US', AT)).toBeNull();
  });
});

describe('a locale that cannot be read', () => {
  it('falls back to a 24-hour clock', () => {
    expect(usesTwelve('!!')).toBe(false);
  });
});
