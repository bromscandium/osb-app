import { describe, expect, it } from 'bun:test';

import {
  DEFAULT_DARK_WINDOW,
  darkAt,
  minutesOf,
  readMinutes,
} from '@/features/appearance/domain/theme-schedule';

const at = (hour: number, minute = 0) => new Date(2026, 7, 28, hour, minute);

describe('a dark window that crosses midnight', () => {
  it('is dark in the evening and the small hours', () => {
    expect(darkAt(at(21), DEFAULT_DARK_WINDOW)).toBe(true);
    expect(darkAt(at(3), DEFAULT_DARK_WINDOW)).toBe(true);
  });

  it('is light through the day', () => {
    expect(darkAt(at(9), DEFAULT_DARK_WINDOW)).toBe(false);
    expect(darkAt(at(19, 59), DEFAULT_DARK_WINDOW)).toBe(false);
  });

  it('turns at the minute it is told to, and back at the other end', () => {
    expect(darkAt(at(20), DEFAULT_DARK_WINDOW)).toBe(true);
    expect(darkAt(at(7), DEFAULT_DARK_WINDOW)).toBe(false);
  });
});

describe('a dark window inside one day', () => {
  const siesta = { from: 13 * 60, to: 15 * 60 };

  it('holds only between its ends', () => {
    expect(darkAt(at(14), siesta)).toBe(true);
    expect(darkAt(at(12, 59), siesta)).toBe(false);
    expect(darkAt(at(15), siesta)).toBe(false);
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
    expect(minutesOf(at(20, 30))).toBe(DEFAULT_DARK_WINDOW.from + 30);
  });
});
