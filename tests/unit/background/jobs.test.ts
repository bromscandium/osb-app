import { describe, expect, it } from 'bun:test';

import {
  backgroundJobList,
  didSomething,
  dueForBackup,
  MINIMUM_INTERVAL_MINUTES,
  type BackgroundReport,
} from '@/features/background/domain/jobs';

const report = (over: Partial<BackgroundReport> = {}): BackgroundReport => ({
  posted: 0,
  alerted: 0,
  ratesRefreshed: false,
  backedUp: false,
  ...over,
});

describe('didSomething', () => {
  it('is quiet when a wake-up found nothing to do', () => {
    expect(didSomething(report())).toBe(false);
  });

  it('counts any of the three as work', () => {
    expect(didSomething(report({ posted: 1 }))).toBe(true);
    expect(didSomething(report({ alerted: 1 }))).toBe(true);
    expect(didSomething(report({ ratesRefreshed: true }))).toBe(true);
    expect(didSomething(report({ backedUp: true }))).toBe(true);
  });
});

describe('the background job list', () => {
  it('names every job it claims to do', () => {
    expect(backgroundJobList.map((job) => job.key)).toEqual([
      'recurring',
      'budgets',
      'rates',
      'backup',
    ]);
  });

  it('asks for no more often than Android will allow', () => {
    expect(MINIMUM_INTERVAL_MINUTES).toBeGreaterThanOrEqual(15);
  });
});

describe('dueForBackup', () => {
  const now = new Date('2026-08-13T12:00:00.000Z');

  it('is due when there has never been one', () => {
    expect(dueForBackup(null, now)).toBe(true);
    expect(dueForBackup('not a date', now)).toBe(true);
  });

  it('waits out the week', () => {
    expect(dueForBackup('2026-08-10T12:00:00.000Z', now)).toBe(false);
    expect(dueForBackup('2026-08-06T12:00:00.000Z', now)).toBe(true);
  });

  it('takes the interval it is given', () => {
    expect(dueForBackup('2026-08-12T12:00:00.000Z', now, 1)).toBe(true);
  });
});
