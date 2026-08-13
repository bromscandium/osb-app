import { describe, expect, it } from 'bun:test';

import {
  backgroundJobList,
  didSomething,
  MINIMUM_INTERVAL_MINUTES,
  type BackgroundReport,
} from '@/features/background/domain/jobs';

const report = (over: Partial<BackgroundReport> = {}): BackgroundReport => ({
  posted: 0,
  alerted: 0,
  ratesRefreshed: false,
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
  });
});

describe('the background job list', () => {
  it('names every job it claims to do', () => {
    expect(backgroundJobList.map((job) => job.key)).toEqual([
      'recurring',
      'budgets',
      'rates',
    ]);
  });

  it('asks for no more often than Android will allow', () => {
    expect(MINIMUM_INTERVAL_MINUTES).toBeGreaterThanOrEqual(15);
  });
});
