import { describe, expect, it } from 'bun:test';

import { accountBalance, netWorth } from '@/features/accounts/domain/balance';
import { fromMicros, microsFromRaw, toMicros } from '@/lib/money';

const balanceOf = (input: Parameters<typeof accountBalance>[0]) =>
  fromMicros(accountBalance(input));

describe('accountBalance', () => {
  it('is the opening balance when nothing has happened', () => {
    expect(
      balanceOf({
        accountId: 'a',
        openingBalance: toMicros(100),
        outgoing: 0,
        incoming: 0,
      }),
    ).toBe(100);
  });

  it('subtracts expenses, which are stored negative', () => {
    expect(
      balanceOf({
        accountId: 'a',
        openingBalance: toMicros(100),
        outgoing: toMicros(-30),
        incoming: 0,
      }),
    ).toBe(70);
  });

  it('adds income', () => {
    expect(
      balanceOf({
        accountId: 'a',
        openingBalance: toMicros(100),
        outgoing: toMicros(45.5),
        incoming: 0,
      }),
    ).toBe(145.5);
  });

  it('moves a transfer out of the source and into the destination', () => {
    const amount = toMicros(-40);

    const source = balanceOf({
      accountId: 'source',
      openingBalance: toMicros(100),
      outgoing: amount,
      incoming: 0,
    });

    const destination = balanceOf({
      accountId: 'destination',
      openingBalance: toMicros(0),
      outgoing: 0,
      incoming: amount,
    });

    expect(source).toBe(60);
    expect(destination).toBe(40);
  });

  it('conserves money across a transfer', () => {
    const amount = toMicros(-40);

    const before = 100 + 0;
    const after =
      balanceOf({
        accountId: 'source',
        openingBalance: toMicros(100),
        outgoing: amount,
        incoming: 0,
      }) +
      balanceOf({
        accountId: 'destination',
        openingBalance: toMicros(0),
        outgoing: 0,
        incoming: amount,
      });

    expect(after).toBe(before);
  });

  it('allows a negative balance, as a credit card has', () => {
    expect(
      balanceOf({
        accountId: 'card',
        openingBalance: 0,
        outgoing: toMicros(-250),
        incoming: 0,
      }),
    ).toBe(-250);
  });
});

describe('netWorth', () => {
  it('is zero with no accounts', () => {
    const total = netWorth([]);

    expect(fromMicros(total.assets)).toBe(0);
    expect(fromMicros(total.liabilities)).toBe(0);
    expect(fromMicros(total.total)).toBe(0);
  });

  it('adds liabilities rather than subtracting them, since they are negative', () => {
    const total = netWorth([
      { group: 'asset', balance: toMicros(1000), fxRate: 1 },
      { group: 'liability', balance: toMicros(-250), fxRate: 1 },
    ]);

    expect(fromMicros(total.assets)).toBe(1000);
    expect(fromMicros(total.liabilities)).toBe(-250);
    expect(fromMicros(total.total)).toBe(750);
  });

  it('excludes unaccounted accounts from every figure', () => {
    const total = netWorth([
      { group: 'asset', balance: toMicros(100), fxRate: 1 },
      { group: 'unaccounted', balance: toMicros(9999), fxRate: 1 },
    ]);

    expect(fromMicros(total.total)).toBe(100);
  });

  it('converts by the account rate before summing', () => {
    const total = netWorth([
      { group: 'asset', balance: toMicros(100), fxRate: 1 },
      { group: 'asset', balance: toMicros(100), fxRate: 43.5 },
    ]);

    expect(fromMicros(total.assets)).toBeCloseTo(4450, 2);
  });

  it('keeps totals exact rather than drifting through floats', () => {
    const rows = Array.from({ length: 300 }, () => ({
      group: 'asset' as const,
      balance: toMicros(0.1),
      fxRate: 1,
    }));

    expect(netWorth(rows).total).toBe(microsFromRaw(30_000_000));
  });
});
