import { describe, expect, it } from 'bun:test';

import {
  expiryFrom,
  hoursLeft,
  isOpen,
  isWindow,
  warnAt,
  DEFAULT_WINDOW,
  VAULT_WINDOWS,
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
    expect(warnAt('2026-08-20T12:00:00.000Z')).toBe('2026-08-19T12:00:00.000Z');
  });

  it('has nothing to warn about with no window', () => {
    expect(warnAt(null)).toBeNull();
    expect(warnAt('rubbish')).toBeNull();
  });

  it('offers a default among the lengths it offers', () => {
    expect(VAULT_WINDOWS).toContain(DEFAULT_WINDOW);
  });

  it('recognises only the lengths it offers', () => {
    expect(isWindow(7)).toBe(true);
    expect(isWindow(3)).toBe(false);
  });
});
