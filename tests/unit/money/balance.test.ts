import { describe, expect, it } from 'bun:test';

import { accountBalance, netWorth } from '@/features/accounts/domain/balance';
import { fromMicros, microsFromRaw, toMicros } from '@/lib/money';

const balanceOf = (input: Parameters<typeof accountBalance>[0]) =>
  fromMicros(accountBalance(input));

describe('accountBalance', () => {
  it('is the opening balance when nothing has moved', () => {
    expect(
      balanceOf({
        openingBalance: toMicros(500),
        movement: 0,
        counterMovement: 0,
      }),
    ).toBe(500);
  });

  it('adds what the account itself spent and earned', () => {
    expect(
      balanceOf({
        openingBalance: toMicros(500),
        movement: toMicros(-120),
        counterMovement: 0,
      }),
    ).toBe(380);
  });

  it('credits what a transfer brought in', () => {
    expect(
      balanceOf({
        openingBalance: 0,
        movement: 0,
        counterMovement: toMicros(42.6),
      }),
    ).toBe(42.6);
  });

  it('does not move when a rate does, because no rate is read', () => {
    const input = {
      openingBalance: toMicros(100),
      movement: toMicros(-30),
      counterMovement: toMicros(5),
    };

    expect(balanceOf(input)).toBe(75);
    expect(balanceOf(input)).toBe(75);
  });

  it('goes below zero, which a credit card does', () => {
    expect(
      balanceOf({
        openingBalance: 0,
        movement: toMicros(-3432.34),
        counterMovement: 0,
      }),
    ).toBe(-3432.34);
  });

  it('keeps whole micros rather than drifting through floats', () => {
    expect(
      balanceOf({
        openingBalance: toMicros(0.1),
        movement: toMicros(0.2),
        counterMovement: 0,
      }),
    ).toBe(0.3);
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
