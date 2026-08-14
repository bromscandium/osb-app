import { describe, expect, it } from 'bun:test';

import {
  bucketRange,
  grainOf,
  labelOf,
  newCursor,
  rangeOf,
  spanDays,
  stepBy,
  type PeriodCursor,
} from '@/features/reports/domain/report-period';

const cursor = (over: Partial<PeriodCursor> = {}): PeriodCursor => ({
  span: 'month',
  anchor: new Date(2026, 7, 13).toISOString(),
  custom: {
    from: new Date(2026, 5, 1).toISOString(),
    to: new Date(2026, 5, 30, 23, 59, 59, 999).toISOString(),
  },
  ...over,
});

const day = (iso: string): string => {
  const date = new Date(iso);

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

describe('rangeOf', () => {
  it('covers the whole month the anchor falls in', () => {
    const range = rangeOf(cursor());

    expect(day(range.from)).toBe('2026-08-01');
    expect(day(range.to)).toBe('2026-08-31');
  });

  it('covers the quarter the anchor falls in', () => {
    const range = rangeOf(cursor({ span: 'quarter' }));

    expect(day(range.from)).toBe('2026-07-01');
    expect(day(range.to)).toBe('2026-09-30');
  });

  it('covers the year', () => {
    const range = rangeOf(cursor({ span: 'year' }));

    expect(day(range.from)).toBe('2026-01-01');
    expect(day(range.to)).toBe('2026-12-31');
  });

  it('hands back the chosen range untouched', () => {
    const chosen = cursor({ span: 'custom' });

    expect(rangeOf(chosen)).toEqual(chosen.custom);
  });

  it('ends the last day at midnight less a millisecond', () => {
    const range = rangeOf(cursor());

    expect(new Date(range.to).getHours()).toBe(23);
    expect(new Date(range.to).getMilliseconds()).toBe(999);
  });
});

describe('stepBy', () => {
  it('walks back a month', () => {
    expect(day(rangeOf(stepBy(cursor(), -1)).from)).toBe('2026-07-01');
  });

  it('walks across a year boundary', () => {
    const january = cursor({ anchor: new Date(2026, 0, 15).toISOString() });

    expect(day(rangeOf(stepBy(january, -1)).from)).toBe('2025-12-01');
  });

  it('walks a quarter at a time', () => {
    const back = stepBy(cursor({ span: 'quarter' }), -1);

    expect(day(rangeOf(back).from)).toBe('2026-04-01');
  });

  it('walks a year at a time', () => {
    expect(day(rangeOf(stepBy(cursor({ span: 'year' }), 1)).from)).toBe(
      '2027-01-01',
    );
  });

  it('walks a chosen range by its own length', () => {
    const back = stepBy(cursor({ span: 'custom' }), -1);

    expect(day(back.custom.to)).toBe('2026-05-31');
  });
});

describe('grainOf', () => {
  it('cuts a month into days', () => {
    expect(grainOf(cursor())).toBe('day');
  });

  it('cuts a quarter into weeks', () => {
    expect(grainOf(cursor({ span: 'quarter' }))).toBe('week');
  });

  it('cuts a year into months', () => {
    expect(grainOf(cursor({ span: 'year' }))).toBe('month');
  });

  it('reads a chosen range by its length', () => {
    const short = cursor({
      span: 'custom',
      custom: {
        from: new Date(2026, 5, 1).toISOString(),
        to: new Date(2026, 5, 20).toISOString(),
      },
    });

    const long = cursor({
      span: 'custom',
      custom: {
        from: new Date(2020, 0, 1).toISOString(),
        to: new Date(2026, 0, 1).toISOString(),
      },
    });

    expect(grainOf(short)).toBe('day');
    expect(grainOf(long)).toBe('year');
  });
});

describe('spanDays', () => {
  it('counts the days a range covers', () => {
    expect(
      spanDays({
        from: new Date(2026, 5, 1).toISOString(),
        to: new Date(2026, 5, 11).toISOString(),
      }),
    ).toBe(10);
  });

  it('never reports nothing', () => {
    const same = new Date(2026, 5, 1).toISOString();

    expect(spanDays({ from: same, to: same })).toBe(1);
  });
});

describe('labelOf', () => {
  it('names a quarter without asking the platform', () => {
    expect(labelOf(cursor({ span: 'quarter' }), 'en')).toBe('Q3 2026');
  });

  it('names a year', () => {
    expect(labelOf(cursor({ span: 'year' }), 'en')).toBe('2026');
  });

  it('names a month', () => {
    expect(labelOf(cursor(), 'en')).toContain('2026');
  });
});

describe('newCursor', () => {
  it('starts on the period holding today', () => {
    const today = new Date(2026, 7, 13);

    expect(day(rangeOf(newCursor('month', today)).from)).toBe('2026-08-01');
  });
});

describe('bucketRange', () => {
  it('opens a day', () => {
    const range = bucketRange('2026-08-13', 'day');

    expect(day(range.from)).toBe('2026-08-13');
    expect(day(range.to)).toBe('2026-08-13');
  });

  it('opens a week', () => {
    const range = bucketRange('2026-08-10', 'week');

    expect(day(range.to)).toBe('2026-08-16');
  });

  it('opens a month', () => {
    const range = bucketRange('2026-02', 'month');

    expect(day(range.from)).toBe('2026-02-01');
    expect(day(range.to)).toBe('2026-02-28');
  });

  it('opens a year', () => {
    const range = bucketRange('2026', 'year');

    expect(day(range.from)).toBe('2026-01-01');
    expect(day(range.to)).toBe('2026-12-31');
  });
});
