import { describe, expect, it } from 'bun:test';

import {
  allowedByDefault,
  noticeKinds,
  readPrefs,
  wanted,
  withChannel,
} from '@/features/notifications/domain/kinds';
import {
  daysBeforeFrom,
  heldIds,
  reminderTiming,
  remindersFor,
} from '@/features/recurring/domain/reminders';

describe('notice preferences', () => {
  it('says yes to everything until told otherwise', () => {
    const prefs = allowedByDefault();

    for (const kind of noticeKinds) {
      expect(wanted(prefs, kind, 'system')).toBe(true);
      expect(wanted(prefs, kind, 'inApp')).toBe(true);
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
