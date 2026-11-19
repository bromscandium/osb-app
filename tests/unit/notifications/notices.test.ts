import { describe, expect, it } from 'bun:test';

import {
  allowedByDefault,
  noticeKinds,
  readPrefs,
  wanted,
  withChannel,
} from '@/features/notifications/domain/kinds';
import {
  clockAt,
  daysBeforeFrom,
  heldIds,
  reminderTiming,
  remindersFor,
} from '@/features/recurring/domain/reminders';

describe('notice preferences', () => {
  it('says yes to everything but the daily digest until told otherwise', () => {
    const prefs = allowedByDefault();

    for (const kind of noticeKinds) {
      const on = kind !== 'dailyDigest';

      expect(wanted(prefs, kind, 'system')).toBe(on);
      expect(wanted(prefs, kind, 'inApp')).toBe(on);
    }
  });

  it('changes one channel of one kind and leaves the rest', () => {
    const next = withChannel(allowedByDefault(), 'budgetNear', 'system', false);

    expect(wanted(next, 'budgetNear', 'system')).toBe(false);
    expect(wanted(next, 'budgetNear', 'inApp')).toBe(true);
    expect(wanted(next, 'budgetOver', 'system')).toBe(true);
  });

  it('reads back what it wrote', () => {
    const next = withChannel(
      allowedByDefault(),
      'draftsWaiting',
      'inApp',
      false,
    );

    expect(readPrefs(JSON.stringify(next))).toEqual(next);
  });

  it('treats nonsense as nothing said', () => {
    expect(readPrefs(null)).toEqual(allowedByDefault());
    expect(readPrefs('not json')).toEqual(allowedByDefault());
    expect(readPrefs('{"budgetNear":{"system":"yes"}}')).toEqual(
      allowedByDefault(),
    );
  });
});

describe('recurring reminders', () => {
  const now = new Date('2026-08-13T12:00:00.000Z');

  const row = (over = {}) => ({
    id: 'one',
    nextRunAt: '2026-08-20T09:00:00.000Z',
    autoPost: false,
    remindOn: true,
    remindDays: 1,
    remindHour: 12,
    remindMinute: 0,
    ...over,
  });

  it('warns a day before the payment at noon by default', () => {
    const [reminder] = remindersFor([row()], now);
    const when = new Date(reminder?.at ?? '');
    const due = new Date('2026-08-20T09:00:00.000Z');

    expect(when.getDate()).toBe(due.getDate() - 1);
    expect(when.getHours()).toBe(12);
    expect(when.getMinutes()).toBe(0);
  });

  it('follows the days and time set on each payment', () => {
    const [reminder] = remindersFor(
      [row({ remindDays: 3, remindHour: 8, remindMinute: 15 })],
      now,
    );
    const when = new Date(reminder?.at ?? '');

    expect(when.getDate()).toBe(17);
    expect(when.getHours()).toBe(8);
    expect(when.getMinutes()).toBe(15);
  });

  it('can warn on the day itself', () => {
    const [reminder] = remindersFor(
      [row({ remindDays: 0, remindHour: 7 })],
      now,
    );

    expect(new Date(reminder?.at ?? '').getDate()).toBe(
      new Date('2026-08-20T09:00:00.000Z').getDate(),
    );
  });

  it('says nothing about a payment whose reminder is off', () => {
    expect(remindersFor([row({ remindOn: false })], now)).toHaveLength(0);
    expect(reminderTiming(row({ remindOn: false }))).toBeNull();
  });

  it('mends a stored timing that is out of range', () => {
    expect(
      reminderTiming(
        row({ remindDays: 500, remindHour: 40, remindMinute: -1 }),
      ),
    ).toEqual({ days: 90, hour: 12, minute: 0 });
  });

  it('says nothing about a date it cannot read', () => {
    expect(remindersFor([row({ nextRunAt: 'not a date' })], now)).toHaveLength(
      0,
    );
  });

  it('says nothing about payments that post themselves', () => {
    expect(remindersFor([row({ autoPost: true })], now)).toHaveLength(0);
  });

  it('says nothing about a payment with no next run', () => {
    expect(remindersFor([row({ nextRunAt: null })], now)).toHaveLength(0);
  });

  it('drops a reminder whose moment has already passed', () => {
    expect(
      remindersFor([row({ nextRunAt: '2026-08-13T13:00:00.000Z' })], now),
    ).toHaveLength(0);
  });

  it('puts the nearest first', () => {
    const reminders = remindersFor(
      [
        row({ id: 'later', nextRunAt: '2026-09-01T09:00:00.000Z' }),
        row({ id: 'sooner', nextRunAt: '2026-08-20T09:00:00.000Z' }),
      ],
      now,
    );

    expect(reminders.map((reminder) => reminder.id)).toEqual([
      'sooner',
      'later',
    ]);
  });
});

describe('heldIds', () => {
  it('reads what was kept', () => {
    expect(heldIds('{"one":"abc"}')).toEqual({ one: 'abc' });
  });

  it('forgets rubbish rather than throwing', () => {
    expect(heldIds(null)).toEqual({});
    expect(heldIds('[]')).toEqual({});
    expect(heldIds('nope')).toEqual({});
  });
});

describe('daysBeforeFrom', () => {
  it('reads a typed number of days', () => {
    expect(daysBeforeFrom('3')).toBe(3);
    expect(daysBeforeFrom('0')).toBe(0);
  });

  it('falls back to a day for nothing or nonsense', () => {
    expect(daysBeforeFrom('')).toBe(1);
    expect(daysBeforeFrom('abc')).toBe(1);
    expect(daysBeforeFrom('-2')).toBe(1);
  });

  it('will not reach past the longest gap', () => {
    expect(daysBeforeFrom('900')).toBe(90);
  });
});

describe('recurring reminder edges', () => {
  const row = (over = {}) => ({
    id: 'one',
    nextRunAt: '2026-08-20T09:00:00.000Z',
    autoPost: false,
    remindOn: true,
    remindDays: 1,
    remindHour: 12,
    remindMinute: 0,
    ...over,
  });
  const early = new Date('2026-01-01T00:00:00.000Z');

  it('reads a typed day count with a decimal comma', () => {
    expect(daysBeforeFrom('2,5')).toBe(2);
    expect(daysBeforeFrom(' 3 ')).toBe(3);
  });

  it('falls back to the default for blank input', () => {
    expect(daysBeforeFrom('   ')).toBe(1);
  });

  it('says nothing for a payment that posts itself or has no next run', () => {
    expect(remindersFor([row({ autoPost: true })], early)).toHaveLength(0);
    expect(remindersFor([row({ nextRunAt: null })], early)).toHaveLength(0);
  });

  it('drops a reminder due at this very moment', () => {
    const [reminder] = remindersFor([row()], early);
    const at = new Date(reminder?.at ?? '');

    expect(remindersFor([row()], at)).toHaveLength(0);
  });

  it('keeps only a stored object of ids', () => {
    expect(heldIds('{"a":"n1"}')).toEqual({ a: 'n1' });
    expect(heldIds('5')).toEqual({});
    expect(heldIds('null')).toEqual({});
    expect(heldIds('["n1"]')).toEqual({});
  });

  it('sets a clock time today to the minute', () => {
    const at = new Date(clockAt(8, 15));
    const today = new Date();

    expect(at.getDate()).toBe(today.getDate());
    expect(at.getHours()).toBe(8);
    expect(at.getMinutes()).toBe(15);
    expect(at.getSeconds()).toBe(0);
    expect(at.getMilliseconds()).toBe(0);
  });
});
