import { describe, expect, it } from 'bun:test';

import {
  anyDuty,
  asBackupDays,
  BACKUP_DAYS_MAX,
  BACKUP_OFF,
  backgroundJobList,
  didSomething,
  dueForBackup,
  dutyList,
  MINIMUM_INTERVAL_MINUTES,
  type BackgroundDuties,
  type BackgroundReport,
} from '@/features/background/domain/jobs';

const report = (over: Partial<BackgroundReport> = {}): BackgroundReport => ({
  posted: 0,
  alerted: 0,
  ratesRefreshed: false,
  backedUp: false,
  ...over,
});

const duties = (over: Partial<BackgroundDuties> = {}): BackgroundDuties => ({
  backups: false,
  recurring: false,
  budgets: false,
  rates: false,
  ...over,
});

describe('didSomething', () => {
  it('is quiet when a wake-up found nothing to do', () => {
    expect(didSomething(report())).toBe(false);
  });

  it('counts any of the four as work', () => {
    expect(didSomething(report({ posted: 1 }))).toBe(true);
    expect(didSomething(report({ alerted: 1 }))).toBe(true);
    expect(didSomething(report({ ratesRefreshed: true }))).toBe(true);
    expect(didSomething(report({ backedUp: true }))).toBe(true);
  });
});

describe('duties', () => {
  it('asks for no waking when nothing wants it', () => {
    expect(anyDuty(duties())).toBe(false);
    expect(dutyList(duties())).toEqual([]);
  });

  it('wakes for a single duty', () => {
    expect(anyDuty(duties({ rates: true }))).toBe(true);
    expect(dutyList(duties({ rates: true }))).toEqual(['rates']);
  });

  it('names every job it can do', () => {
    expect(backgroundJobList.map((job) => job.key)).toEqual([
      'recurring',
      'budgets',
      'rates',
      'backups',
    ]);
  });

  it('asks for no more often than Android will allow', () => {
    expect(MINIMUM_INTERVAL_MINUTES).toBeGreaterThanOrEqual(15);
  });
});

describe('asBackupDays', () => {
  it('takes any number of days it is given', () => {
    expect(asBackupDays(3)).toBe(3);
    expect(asBackupDays('14')).toBe(14);
  });

  it('reads nothing, nonsense and zero as off', () => {
    expect(asBackupDays(null)).toBe(BACKUP_OFF);
    expect(asBackupDays('soon')).toBe(BACKUP_OFF);
    expect(asBackupDays(0)).toBe(BACKUP_OFF);
    expect(asBackupDays(-5)).toBe(BACKUP_OFF);
  });

  it('will not be asked to wait longer than a year', () => {
    expect(asBackupDays(4000)).toBe(BACKUP_DAYS_MAX);
  });
});

describe('dueForBackup', () => {
  const now = new Date('2026-08-14T12:00:00.000Z');

  it('is due when there has never been one', () => {
    expect(dueForBackup(null, now, 7)).toBe(true);
    expect(dueForBackup('not a date', now, 7)).toBe(true);
  });

  it('waits out the days it was given', () => {
    expect(dueForBackup('2026-08-11T12:00:00.000Z', now, 7)).toBe(false);
    expect(dueForBackup('2026-08-11T12:00:00.000Z', now, 3)).toBe(true);
  });

  it('never comes due when it is off', () => {
    expect(dueForBackup(null, now, BACKUP_OFF)).toBe(false);
  });
});
