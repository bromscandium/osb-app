import { describe, expect, it } from 'bun:test';

import {
  allowedByDefault,
  noticeKinds,
  readPrefs,
  wanted,
  withChannel,
} from '@/features/notifications/domain/kinds';
import {
  heldIds,
  remindAt,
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
    ...over,
  });

  it('warns half a day before the payment', () => {
    expect(remindAt('2026-08-20T09:00:00.000Z')).toBe(
      '2026-08-19T21:00:00.000Z',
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
