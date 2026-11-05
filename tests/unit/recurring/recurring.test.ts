import { describe, expect, it } from 'bun:test';

import {
  advance,
  dueRuns,
  followingRun,
  nextRunAfter,
  type Schedule,
} from '@/features/recurring/domain/schedule';

const schedule = (overrides: Partial<Schedule> = {}): Schedule => ({
  frequency: 'monthly',
  interval: 1,
  startsOn: '2026-01-15T09:00:00.000Z',
  endsOn: null,
  nextRunAt: null,
  occurrenceLimit: null,
  ...overrides,
});

describe('advance', () => {
  it('moves by whole days, weeks and years', () => {
    const from = new Date(2026, 0, 15);

    expect(advance(from, 'daily', 3).getDate()).toBe(18);
    expect(advance(from, 'weekly', 2).getDate()).toBe(29);
    expect(advance(from, 'yearly', 1).getFullYear()).toBe(2027);
  });

  it('keeps the day of the month where the month is long enough', () => {
    expect(advance(new Date(2026, 0, 15), 'monthly', 1).getDate()).toBe(15);
  });

  it('clamps to the last day of a shorter month rather than overflowing', () => {
    const january31 = new Date(2026, 0, 31);
    const next = advance(january31, 'monthly', 1);

    expect(next.getMonth()).toBe(1);
    expect(next.getDate()).toBe(28);
  });

  it('never moves backwards, whatever interval it is given', () => {
    const from = new Date(2026, 0, 15);

    expect(advance(from, 'daily', 0).getTime()).toBeGreaterThan(from.getTime());
    expect(advance(from, 'daily', -5).getTime()).toBeGreaterThan(
      from.getTime(),
    );
  });
});

describe('dueRuns', () => {
  it('owes nothing before the start', () => {
    const runs = dueRuns(schedule(), new Date('2026-01-01T00:00:00.000Z'));

    expect(runs).toHaveLength(0);
  });

  it('catches up on every payment missed while the app was closed', () => {
    const runs = dueRuns(schedule(), new Date('2026-04-20T00:00:00.000Z'));

    expect(runs).toHaveLength(4);
    expect(runs[0]?.getMonth()).toBe(0);
    expect(runs[3]?.getMonth()).toBe(3);
  });

  it('stops at the end date', () => {
    const runs = dueRuns(
      schedule({ endsOn: '2026-03-01T00:00:00.000Z' }),
      new Date('2026-12-01T00:00:00.000Z'),
    );

    expect(runs).toHaveLength(2);
  });

  it('respects an occurrence limit', () => {
    const runs = dueRuns(
      schedule({ occurrenceLimit: 3 }),
      new Date('2027-12-01T00:00:00.000Z'),
    );

    expect(runs).toHaveLength(3);
  });

  it('does not run away on a schedule left for years', () => {
    const runs = dueRuns(
      schedule({ frequency: 'daily' }),
      new Date('2030-01-01T00:00:00.000Z'),
    );

    expect(runs.length).toBeLessThanOrEqual(60);
  });
});

describe('nextRunAfter', () => {
  it('is the run after the last one owed', () => {
    const next = nextRunAfter(schedule(), new Date('2026-03-20T00:00:00.000Z'));

    expect(next?.getMonth()).toBe(3);
  });

  it('is nothing once the schedule has ended', () => {
    const next = nextRunAfter(
      schedule({ endsOn: '2026-02-01T00:00:00.000Z' }),
      new Date('2026-12-01T00:00:00.000Z'),
    );

    expect(next).toBeNull();
  });
});

describe('the run after the next one', () => {
  it('moves a future run on by one step, rather than leaving it in place', () => {
    const future = schedule({ nextRunAt: '2099-03-15T09:00:00.000Z' });
    const next = followingRun(future);

    expect(next?.getTime()).toBe(
      advance(new Date('2099-03-15T09:00:00.000Z'), 'monthly', 1).getTime(),
    );
    expect(next?.getTime()).not.toBe(
      nextRunAfter(future, new Date('2026-01-01T00:00:00.000Z'))?.getTime(),
    );
  });

  it('moves an overdue run on by exactly one step, not to the present', () => {
    const late = schedule({ nextRunAt: '2026-01-15T09:00:00.000Z' });

    expect(followingRun(late)?.toISOString()).toBe(
      advance(new Date('2026-01-15T09:00:00.000Z'), 'monthly', 1).toISOString(),
    );
  });

  it('finishes the schedule when the step passes its end', () => {
    expect(
      followingRun(
        schedule({
          nextRunAt: '2026-01-15T09:00:00.000Z',
          endsOn: '2026-02-01T00:00:00.000Z',
        }),
      ),
    ).toBeNull();
  });
});

describe('schedule boundaries', () => {
  const start = '2026-01-15T09:00:00.000Z';

  it('owes a run falling exactly now', () => {
    expect(dueRuns(schedule(), new Date(start))).toHaveLength(1);
  });

  it('owes a run falling exactly on the end date', () => {
    const runs = dueRuns(
      schedule({ endsOn: start }),
      new Date('2026-12-01T00:00:00.000Z'),
    );

    expect(runs).toHaveLength(1);
  });

  it('waits for a stored next run that is still ahead', () => {
    const next = nextRunAfter(
      schedule({ nextRunAt: '2026-05-15T09:00:00.000Z' }),
      new Date('2026-01-01T00:00:00.000Z'),
    );

    expect(next?.toISOString()).toBe('2026-05-15T09:00:00.000Z');
  });

  it('keeps a next run that lands on or before the end date', () => {
    const now = new Date(start);
    const second = advance(new Date(start), 'monthly', 1).toISOString();

    expect(nextRunAfter(schedule({ endsOn: second }), now)?.toISOString()).toBe(
      second,
    );
    expect(
      nextRunAfter(schedule({ endsOn: '2099-01-01T00:00:00.000Z' }), now),
    ).not.toBeNull();
    expect(followingRun(schedule({ endsOn: second }))?.toISOString()).toBe(
      second,
    );
    expect(
      followingRun(schedule({ endsOn: '2099-01-01T00:00:00.000Z' })),
    ).not.toBeNull();
  });
});
