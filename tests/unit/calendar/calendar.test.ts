import { describe, expect, it } from 'bun:test';

import {
  addMonths,
  buildMonth,
  isoDay,
  monthTitle,
  sameDay,
  startOfMonth,
  weekdayLabels,
  WEEK_STARTS_ON,
  withDayOf,
} from '@/features/calendar/domain/month';

describe('isoDay', () => {
  it('pads month and day', () => {
    expect(isoDay(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('uses local components, not UTC, so the day never shifts', () => {
    const date = new Date(2026, 7, 3, 23, 30);
    expect(isoDay(date)).toBe('2026-08-03');
  });
});

describe('buildMonth', () => {
  const august = new Date(2026, 7, 1);
  const weeks = buildMonth(august, new Date(2026, 7, 3));

  it('always returns six weeks, so the grid height never jumps', () => {
    expect(weeks).toHaveLength(6);
    for (const week of weeks) expect(week).toHaveLength(7);
  });

  it('starts weeks on Monday', () => {
    expect(WEEK_STARTS_ON).toBe(1);
    expect(weeks[0]?.[0]?.date.getDay()).toBe(1);
  });

  it('contains every day of the month exactly once', () => {
    const inMonth = weeks
      .flat()
      .filter((day) => day.inCurrentMonth)
      .map((day) => day.dayOfMonth);

    expect(inMonth).toHaveLength(31);
    expect(new Set(inMonth).size).toBe(31);
  });

  it('marks leading and trailing days as outside the month', () => {
    const first = weeks[0]?.[0];
    expect(first?.inCurrentMonth).toBe(false);
    expect(first?.date.getMonth()).toBe(6);
  });

  it('marks today', () => {
    const today = weeks.flat().filter((day) => day.isToday);
    expect(today).toHaveLength(1);
    expect(today[0]?.dayOfMonth).toBe(3);
  });

  it('handles a February that starts on a Sunday', () => {
    const february = buildMonth(new Date(2026, 1, 1));
    const inMonth = february.flat().filter((day) => day.inCurrentMonth);

    expect(inMonth).toHaveLength(28);
  });

  it('handles a leap February', () => {
    const february = buildMonth(new Date(2028, 1, 1));
    const inMonth = february.flat().filter((day) => day.inCurrentMonth);

    expect(inMonth).toHaveLength(29);
  });
});

describe('month navigation', () => {
  it('moves forward and backward across a year boundary', () => {
    expect(isoDay(addMonths(new Date(2026, 11, 1), 1))).toBe('2027-01-01');
    expect(isoDay(addMonths(new Date(2026, 0, 1), -1))).toBe('2025-12-01');
  });

  it('normalises to the first of the month', () => {
    expect(isoDay(startOfMonth(new Date(2026, 7, 23)))).toBe('2026-08-01');
  });
});

describe('withDayOf', () => {
  it('keeps the time and takes the date', () => {
    const original = new Date(2026, 0, 1, 14, 30, 15);
    const result = withDayOf(original, new Date(2026, 7, 3));

    expect(isoDay(result)).toBe('2026-08-03');
    expect(result.getHours()).toBe(14);
    expect(result.getMinutes()).toBe(30);
    expect(result.getSeconds()).toBe(15);
  });
});

describe('sameDay', () => {
  it('ignores the time', () => {
    expect(sameDay(new Date(2026, 7, 3, 1), new Date(2026, 7, 3, 23))).toBe(
      true,
    );
    expect(sameDay(new Date(2026, 7, 3), new Date(2026, 7, 4))).toBe(false);
  });
});

describe('weekdayLabels', () => {
  it('returns seven labels beginning with Monday', () => {
    const labels = weekdayLabels('en');

    expect(labels).toHaveLength(7);
    expect(labels[0]?.toLowerCase()).toContain('mon');
  });

  it('localises', () => {
    expect(weekdayLabels('uk')[0]).not.toBe(weekdayLabels('en')[0]);
  });
});

describe('monthTitle', () => {
  it('always carries the year, whatever the month', () => {
    for (const index of [0, 6, 7, 11]) {
      expect(monthTitle(new Date(2026, index, 1), 'en')).toMatch(/2026$/);
    }
  });

  it('names the month in the given language', () => {
    expect(monthTitle(new Date(2026, 7, 1), 'en')).toBe('August 2026');
  });

  it('does not shift a month at the turn of the year', () => {
    expect(monthTitle(new Date(2026, 0, 1), 'en')).toBe('January 2026');
    expect(monthTitle(new Date(2026, 11, 31), 'en')).toBe('December 2026');
  });
});
