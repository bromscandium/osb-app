import { describe, expect, it } from 'bun:test';

import { flowOf, type FlowRow } from '@/features/accounts/domain/cash-flow';
import { spendableType } from '@/features/accounts/domain/spendable';
import { fromMicros } from '@/lib/money';

const WALLET = new Set(['cash', 'bank']);

const row = (over: Partial<FlowRow> = {}): FlowRow => ({
  type: 'expense',
  amount: -100_000_000,
  currency: 'UAH',
  fxRate: 1,
  accountTypeId: 'bank',
  accountSpendable: null,
  counterAccountTypeId: null,
  counterAccountSpendable: null,
  ...over,
});

describe('cash flow', () => {
  it('counts a spend from the wallet as going out', () => {
    const flow = flowOf([row()], WALLET, 'UAH');

    expect(fromMicros(flow.outgoing)).toBe(100);
    expect(fromMicros(flow.incoming)).toBe(0);
    expect(fromMicros(flow.net)).toBe(-100);
  });

  it('counts money arriving in the wallet as coming in', () => {
    const flow = flowOf(
      [row({ type: 'income', amount: 250_000_000 })],
      WALLET,
      'UAH',
    );

    expect(fromMicros(flow.incoming)).toBe(250);
    expect(fromMicros(flow.net)).toBe(250);
  });

  it('ignores what happens outside the wallet', () => {
    expect(flowOf([row({ accountTypeId: 'crypto' })], WALLET, 'UAH')).toEqual(
      flowOf([], WALLET, 'UAH'),
    );
  });

  it('ignores a move between two accounts inside the wallet', () => {
    const flow = flowOf(
      [
        row({
          type: 'transfer',
          accountTypeId: 'bank',
          counterAccountTypeId: 'cash',
        }),
      ],
      WALLET,
      'UAH',
    );

    expect(fromMicros(flow.net)).toBe(0);
  });

  it('sees money parked outside the wallet as going out', () => {
    const flow = flowOf(
      [
        row({
          type: 'transfer',
          accountTypeId: 'bank',
          counterAccountTypeId: 'crypto',
        }),
      ],
      WALLET,
      'UAH',
    );

    expect(fromMicros(flow.outgoing)).toBe(100);
    expect(fromMicros(flow.net)).toBe(-100);
  });

  it('sees money coming back from outside as coming in', () => {
    const flow = flowOf(
      [
        row({
          type: 'transfer',
          accountTypeId: 'crypto',
          counterAccountTypeId: 'bank',
        }),
      ],
      WALLET,
      'UAH',
    );

    expect(fromMicros(flow.incoming)).toBe(100);
  });

  it('counts in the base currency, not the account one', () => {
    const flow = flowOf(
      [row({ amount: -100_000_000, currency: 'USD', fxRate: 0.5 })],
      WALLET,
      'UAH',
    );

    expect(fromMicros(flow.outgoing)).toBe(50);
  });
});

describe('what starts inside the wallet', () => {
  it('takes cash and bank in', () => {
    expect(spendableType('Cash', 'asset')).toBe(true);
    expect(spendableType('Bank', 'asset')).toBe(true);
  });

  it('leaves what is parked out', () => {
    expect(spendableType('Cryptocurrency', 'asset')).toBe(false);
    expect(spendableType('Investments', 'asset')).toBe(false);
    expect(spendableType('Savings', 'asset')).toBe(false);
    expect(spendableType('Депозит', 'asset')).toBe(false);
  });

  it('leaves debts out whatever they are called', () => {
    expect(spendableType('Credit card', 'liability')).toBe(false);
    expect(spendableType('Other obligations', 'liability')).toBe(false);
  });
});

describe('a fee in the cash flow', () => {
  it('sends the fee out of the wallet on top of the spend', () => {
    const flow = flowOf([row({ fee: 2_000_000, feeFxRate: 1 })], WALLET, 'UAH');

    expect(fromMicros(flow.outgoing)).toBe(102);
  });

  it('counts a transfer fee even when both sides are in the wallet', () => {
    const flow = flowOf(
      [
        row({
          type: 'transfer',
          counterAccountTypeId: 'cash',
          fee: 1_000_000,
          feeCurrency: 'USD',
          feeFxRate: 40,
        }),
      ],
      WALLET,
      'UAH',
    );

    expect(fromMicros(flow.outgoing)).toBe(40);
    expect(fromMicros(flow.net)).toBe(-40);
  });
});

describe('an account paying in another currency', () => {
  it('counts the transaction amount in base, not the account amount', () => {
    const flow = flowOf(
      [row({ amount: -1_000_000_000, currency: 'UAH', fxRate: 1 })],
      WALLET,
      'UAH',
    );

    expect(fromMicros(flow.outgoing)).toBe(1000);
  });

  it('converts a fee held in another currency into base', () => {
    const flow = flowOf(
      [row({ fee: 1_000_000, feeCurrency: 'USD', feeFxRate: 41 })],
      WALLET,
      'UAH',
    );

    expect(fromMicros(flow.outgoing)).toBe(141);
  });
});
