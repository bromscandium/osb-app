import { describe, expect, it } from 'bun:test';

import {
  currentBalances,
  fullReadDue,
  readBalances,
  settledBalances,
  worthReading,
} from '@/features/banks/domain/balances';
import { toMicros } from '@/lib/money';

const range = {
  from: '2026-03-01T00:00:00.000Z',
  to: '2026-03-02T00:00:00.000Z',
};

describe('readBalances', () => {
  it('keeps numeric entries and reads junk as nothing', () => {
    expect(readBalances('{"a":1,"b":"x"}')).toEqual({ a: 1 });
    expect(readBalances(null)).toEqual({});
    expect(readBalances('nope')).toEqual({});
    expect(readBalances('3')).toEqual({});
    expect(readBalances('null')).toEqual({});
  });
});

describe('currentBalances', () => {
  it('drops accounts without a balance and passes a missing list through', () => {
    expect(currentBalances(null)).toBeNull();
    expect(
      currentBalances([
        { externalId: 'a', name: 'a', currency: 'UAH', balance: toMicros(1) },
        { externalId: 'b', name: 'b', currency: 'UAH', balance: null },
      ]),
    ).toEqual({ a: toMicros(1) });
  });
});

describe('worthReading', () => {
  const accounts = [
    { externalId: 'a' },
    { externalId: 'b' },
    { externalId: null },
  ];

  it('reads everything without current balances', () => {
    expect(worthReading(accounts, null, { recorded: {}, backlog: {} })).toEqual(
      accounts,
    );
  });

  it('skips only accounts whose balance matches and have no backlog', () => {
    expect(
      worthReading(
        accounts,
        { a: 1, b: 2 },
        {
          recorded: { a: 1, b: 3 },
          backlog: {},
        },
      ),
    ).toEqual([{ externalId: 'b' }, { externalId: null }]);
    expect(
      worthReading(
        accounts,
        { a: 1, b: 2 },
        {
          recorded: { a: 1, b: 2 },
          backlog: { a: range },
        },
      ),
    ).toEqual([{ externalId: 'a' }, { externalId: null }]);
  });
});

describe('settledBalances', () => {
  it('records only fully read accounts with a known balance', () => {
    expect(
      settledBalances(
        { a: 0, z: 7 },
        { a: 1, b: 2 },
        {
          externalIds: ['a', 'b', 'c'],
          left: { b: range },
        },
      ),
    ).toEqual({ a: 1, z: 7 });
    expect(
      settledBalances({ a: 0 }, null, { externalIds: ['a'], left: {} }),
    ).toEqual({ a: 0 });
  });
});

describe('fullReadDue', () => {
  const now = new Date('2026-03-02T12:00:00.000Z');

  it('is due when no full read was recorded', () => {
    expect(fullReadDue(null, now)).toBe(true);
  });

  it('is due when the record is unreadable', () => {
    expect(fullReadDue('soon', now)).toBe(true);
  });

  it('is due a day after the last full read', () => {
    expect(fullReadDue('2026-03-01T12:00:00.000Z', now)).toBe(true);
  });

  it('waits within the day', () => {
    expect(fullReadDue('2026-03-01T12:00:00.001Z', now)).toBe(false);
  });
});
