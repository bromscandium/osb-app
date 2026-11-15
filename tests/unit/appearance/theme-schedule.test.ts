import { describe, expect, it } from 'bun:test';

import {
  DEFAULT_LIGHT_WINDOW,
  darkAt,
  minutesOf,
  readMinutes,
  schemeFor,
} from '@/features/appearance/domain/theme-schedule';

const at = (hour: number, minute = 0) => new Date(2026, 7, 28, hour, minute);

describe('a daylight window inside one day', () => {
  it('is light through the day', () => {
    expect(darkAt(at(9), DEFAULT_LIGHT_WINDOW)).toBe(false);
    expect(darkAt(at(19, 59), DEFAULT_LIGHT_WINDOW)).toBe(false);
  });

  it('is dark in the evening and the small hours', () => {
    expect(darkAt(at(21), DEFAULT_LIGHT_WINDOW)).toBe(true);
    expect(darkAt(at(3), DEFAULT_LIGHT_WINDOW)).toBe(true);
  });

  it('turns at the minute it is told to, at both ends', () => {
    expect(darkAt(at(7), DEFAULT_LIGHT_WINDOW)).toBe(false);
    expect(darkAt(at(6, 59), DEFAULT_LIGHT_WINDOW)).toBe(true);
    expect(darkAt(at(20), DEFAULT_LIGHT_WINDOW)).toBe(true);
  });
});

describe('a daylight window that crosses midnight', () => {
  const nightShift = { from: 22 * 60, to: 5 * 60 };

  it('is light across midnight and dark through the day', () => {
    expect(darkAt(at(23), nightShift)).toBe(false);
    expect(darkAt(at(2), nightShift)).toBe(false);
    expect(darkAt(at(12), nightShift)).toBe(true);
  });
});

describe('a window with no width', () => {
  it('never goes dark', () => {
    const none = { from: 8 * 60, to: 8 * 60 };

    expect(darkAt(at(8), none)).toBe(false);
    expect(darkAt(at(23), none)).toBe(false);
  });
});

describe('reading a stored time', () => {
  it('takes a minute of the day', () => {
    expect(readMinutes('1230', 0)).toBe(1230);
    expect(readMinutes('0', 60)).toBe(0);
  });

  it('falls back on nonsense and on a time outside the day', () => {
    expect(readMinutes(null, 480)).toBe(480);
    expect(readMinutes('half past', 480)).toBe(480);
    expect(readMinutes('-1', 480)).toBe(480);
    expect(readMinutes('1440', 480)).toBe(480);
  });

  it('counts a clock the same way it stores one', () => {
    expect(minutesOf(at(7, 30))).toBe(DEFAULT_LIGHT_WINDOW.from + 30);
  });
});

describe('the scheme a theme mode resolves to', () => {
  const window = { from: 7 * 60, to: 20 * 60 };

  it('follows the clock on a schedule', () => {
    expect(
      schemeFor({ mode: 'schedule', system: 'light', window }, at(22)),
    ).toBe('dark');
    expect(
      schemeFor({ mode: 'schedule', system: 'dark', window }, at(12)),
    ).toBe('light');
  });

  it('follows the system, reading anything unknown as light', () => {
    expect(schemeFor({ mode: 'system', system: 'dark', window }, at(12))).toBe(
      'dark',
    );
    expect(schemeFor({ mode: 'system', system: null, window }, at(22))).toBe(
      'light',
    );
  });

  it('keeps a fixed choice whatever the hour', () => {
    expect(schemeFor({ mode: 'dark', system: 'light', window }, at(12))).toBe(
      'dark',
    );
    expect(schemeFor({ mode: 'light', system: 'dark', window }, at(22))).toBe(
      'light',
    );
  });
});
