import { describe, expect, it } from 'bun:test';

import {
  expiryFrom,
  hoursLeft,
  isOpen,
  clampWindow,
  warnAt,
  DEFAULT_WINDOW,
  MAX_WINDOW,
} from '@/lib/secrets/window';

const now = new Date('2026-08-13T12:00:00.000Z');

describe('the window a password buys', () => {
  it('closes exactly the chosen number of days later', () => {
    expect(expiryFrom(now, 7)).toBe('2026-08-20T12:00:00.000Z');
  });

  it('never buys less than a day, whatever it is asked for', () => {
    expect(expiryFrom(now, 0)).toBe('2026-08-14T12:00:00.000Z');
    expect(expiryFrom(now, -5)).toBe('2026-08-14T12:00:00.000Z');
  });

  it('is open until the moment it is not', () => {
    const at = expiryFrom(now, 1);

    expect(isOpen(at, now)).toBe(true);
    expect(isOpen(at, new Date('2026-08-14T11:59:59.000Z'))).toBe(true);
    expect(isOpen(at, new Date('2026-08-14T12:00:01.000Z'))).toBe(false);
  });

  it('is shut when nothing was ever unlocked', () => {
    expect(isOpen(null, now)).toBe(false);
    expect(isOpen('not a date', now)).toBe(false);
  });

  it('counts the hours left, and never below zero', () => {
    expect(hoursLeft(expiryFrom(now, 1), now)).toBe(24);
    expect(hoursLeft('2026-08-01T00:00:00.000Z', now)).toBe(0);
    expect(hoursLeft(null, now)).toBe(0);
  });

  it('warns a day before it shuts', () => {
    expect(warnAt('2026-08-20T12:00:00.000Z', now)).toBe(
      '2026-08-19T12:00:00.000Z',
    );
  });

  it('still warns when the window is shorter than a day', () => {
    const at = warnAt(expiryFrom(now, 1), now);

    expect(at).toBe('2026-08-13T12:01:00.000Z');
  });

  it('says nothing when the window shuts before a warning could land', () => {
    expect(
      warnAt(new Date(now.getTime() + 30_000).toISOString(), now),
    ).toBeNull();
  });

  it('has nothing to warn about with no window', () => {
    expect(warnAt(null, now)).toBeNull();
    expect(warnAt('rubbish', now)).toBeNull();
  });

  it('takes any whole number of days a person types', () => {
    expect(clampWindow(3)).toBe(3);
    expect(clampWindow(90)).toBe(90);
  });

  it('never lets the window vanish or run past a year', () => {
    expect(clampWindow(0)).toBe(1);
    expect(clampWindow(-4)).toBe(1);
    expect(clampWindow(10_000)).toBe(MAX_WINDOW);
  });

  it('rounds a typed fraction down and falls back on nonsense', () => {
    expect(clampWindow(7.9)).toBe(7);
    expect(clampWindow(Number.NaN)).toBe(DEFAULT_WINDOW);
  });
});
