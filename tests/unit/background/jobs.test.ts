import { describe, expect, it } from 'bun:test';

import {
  anyDuty,
  asRhythm,
  RHYTHM_OFF,
  rhythmMs,
  rhythmOff,
  rhythmText,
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
  synced: 0,
  ...over,
});

const duties = (over: Partial<BackgroundDuties> = {}): BackgroundDuties => ({
  backups: false,
  recurring: false,
  budgets: false,
  rates: false,
  connections: false,
  ...over,
});

describe('didSomething', () => {
  it('is quiet when a wake-up found nothing to do', () => {
    expect(didSomething(report())).toBe(false);
  });

  it('counts any of the five as work', () => {
    expect(didSomething(report({ posted: 1 }))).toBe(true);
    expect(didSomething(report({ alerted: 1 }))).toBe(true);
    expect(didSomething(report({ ratesRefreshed: true }))).toBe(true);
    expect(didSomething(report({ backedUp: true }))).toBe(true);
    expect(didSomething(report({ synced: 1 }))).toBe(true);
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
      'connections',
    ]);
  });

  it('asks for no more often than Android will allow', () => {
    expect(MINIMUM_INTERVAL_MINUTES).toBeGreaterThanOrEqual(15);
  });
});

describe('asRhythm', () => {
  it('reads what it wrote', () => {
    expect(asRhythm(rhythmText({ every: 3, unit: 'hour' }))).toEqual({
      every: 3,
      unit: 'hour',
    });
    expect(asRhythm(rhythmText({ every: 2, unit: 'week' }))).toEqual({
      every: 2,
      unit: 'week',
    });
  });

  it('reads a bare number the way it was written before there were units', () => {
    expect(asRhythm('7')).toEqual({ every: 7, unit: 'day' });
    expect(asRhythm(14)).toEqual({ every: 14, unit: 'day' });
  });

  it('reads nothing, nonsense and zero as off', () => {
    expect(rhythmOff(asRhythm(null))).toBe(true);
    expect(rhythmOff(asRhythm('soon'))).toBe(true);
    expect(rhythmOff(asRhythm(0))).toBe(true);
    expect(rhythmOff(asRhythm('-5:day'))).toBe(true);
  });

  it('falls back to days when the unit is not one it knows', () => {
    expect(asRhythm('3:fortnight')).toEqual({ every: 3, unit: 'day' });
  });

  it('will not be asked to wait longer than each unit allows', () => {
    expect(asRhythm('4000:day').every).toBe(365);
    expect(asRhythm('4000:hour').every).toBe(24 * 7);
    expect(asRhythm('4000:week').every).toBe(52);
  });
});

describe('rhythmMs', () => {
  it('measures each unit in the milliseconds it is worth', () => {
    expect(rhythmMs({ every: 1, unit: 'hour' })).toBe(3_600_000);
    expect(rhythmMs({ every: 1, unit: 'day' })).toBe(86_400_000);
    expect(rhythmMs({ every: 2, unit: 'week' })).toBe(2 * 604_800_000);
  });
});

describe('dueForBackup', () => {
  const now = new Date('2026-08-14T12:00:00.000Z');
  const weekly = { every: 1, unit: 'week' } as const;

  it('is due when there has never been one', () => {
    expect(dueForBackup(null, now, weekly)).toBe(true);
    expect(dueForBackup('not a date', now, weekly)).toBe(true);
  });

  it('waits out the interval it was given', () => {
    expect(dueForBackup('2026-08-11T12:00:00.000Z', now, weekly)).toBe(false);
    expect(
      dueForBackup('2026-08-11T12:00:00.000Z', now, { every: 3, unit: 'day' }),
    ).toBe(true);
  });

  it('comes due within a day when the interval is hours', () => {
    expect(
      dueForBackup('2026-08-14T09:00:00.000Z', now, { every: 2, unit: 'hour' }),
    ).toBe(true);
    expect(
      dueForBackup('2026-08-14T11:30:00.000Z', now, { every: 2, unit: 'hour' }),
    ).toBe(false);
  });

  it('never comes due when it is off', () => {
    expect(dueForBackup(null, now, RHYTHM_OFF)).toBe(false);
  });
});
