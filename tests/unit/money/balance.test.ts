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
        outgoingInBase: 0,
        incomingInBase: 0,
        baseToAccount: 1,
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
        outgoingInBase: 0,
        incomingInBase: 0,
        baseToAccount: 1,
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
        outgoingInBase: 0,
        incomingInBase: 0,
        baseToAccount: 1,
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
      outgoingInBase: 0,
      incomingInBase: 0,
      baseToAccount: 1,
    });

    const destination = balanceOf({
      accountId: 'destination',
      openingBalance: toMicros(0),
      outgoing: 0,
      incoming: amount,
      outgoingInBase: 0,
      incomingInBase: 0,
      baseToAccount: 1,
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
        outgoingInBase: 0,
        incomingInBase: 0,
        baseToAccount: 1,
      }) +
      balanceOf({
        accountId: 'destination',
        openingBalance: toMicros(0),
        outgoing: 0,
        incoming: amount,
        outgoingInBase: 0,
        incomingInBase: 0,
        baseToAccount: 1,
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
        outgoingInBase: 0,
        incomingInBase: 0,
        baseToAccount: 1,
      }),
    ).toBe(-250);
  });
  it('credits a hryvnia account with hryvnia, not with the euro figure', () => {
    expect(
      balanceOf({
        accountId: 'hryvnia',
        openingBalance: 0,
        outgoing: 0,
        outgoingInBase: 0,
        incoming: 0,
        incomingInBase: toMicros(-10),
        baseToAccount: 43,
      }),
    ).toBe(430);
  });

  it('leaves a same-currency transfer exactly as written', () => {
    expect(
      balanceOf({
        accountId: 'euro',
        openingBalance: 0,
        outgoing: 0,
        outgoingInBase: 0,
        incoming: toMicros(-10),
        incomingInBase: 0,
        baseToAccount: 43,
      }),
    ).toBe(10);
  });

  it("spends from a foreign account in that account's own money", () => {
    expect(
      balanceOf({
        accountId: 'hryvnia',
        openingBalance: toMicros(1000),
        outgoing: 0,
        outgoingInBase: toMicros(-10),
        incoming: 0,
        incomingInBase: 0,
        baseToAccount: 43,
      }),
    ).toBe(570);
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
