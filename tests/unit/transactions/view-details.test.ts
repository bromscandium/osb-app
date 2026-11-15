import { describe, expect, it } from 'bun:test';

import { toMicros } from '@/lib/money';
import {
  accountRateOf,
  balanceBeforeLine,
  correctionMovement,
  decorateDetails,
  type DecorContext,
  viewReady,
  viewSource,
  type BalanceReading,
  type SourceContext,
  type StandingAccount,
  type ViewedRow,
} from '@/features/transactions/domain/view-details';

const row = (overrides: Partial<ViewedRow> = {}): ViewedRow =>
  ({
    id: 'tx',
    type: 'expense',
    amount: toMicros(-10),
    currency: 'USD',
    fxRate: 1,
    accountAmount: null,
    counterAmount: null,
    fee: null,
    feeCurrency: null,
    feeAccountAmount: null,
    occurredAt: '2026-03-01T10:00:00.000Z',
    note: null,
    accountId: 'a',
    counterAccountId: null,
    categoryName: null,
    parentCategoryName: null,
    status: 'accepted',
    createdAt: '2026-03-01T10:00:00.000Z',
    ...overrides,
  }) as ViewedRow;

const context = (overrides: Partial<SourceContext> = {}): SourceContext => ({
  locale: 'en',
  baseCurrency: 'USD',
  accountCurrency: 'USD',
  flipped: false,
  account: 'Card',
  counterAccount: null,
  balanceBefore: null,
  balanceAfter: null,
  tags: '',
  status: 'ok',
  recurrence: null,
  ...overrides,
});

const reading = (id: string, balance: number): BalanceReading => ({
  id,
  currency: 'UAH',
  openingBalance: toMicros(balance),
  movement: 0,
  counterMovement: 0,
});

describe('accountRateOf', () => {
  it('divides what the account paid by what was spent', () => {
    expect(accountRateOf(row({ accountAmount: toMicros(-410) }), 'UAH')).toBe(
      41,
    );
  });

  it.each([
    ['no account currency', row({ accountAmount: toMicros(-410) }), null],
    ['the same currency', row({ accountAmount: toMicros(-410) }), 'USD'],
    ['nothing charged', row(), 'UAH'],
    [
      'nothing spent',
      row({ amount: toMicros(0), accountAmount: toMicros(-1) }),
      'UAH',
    ],
  ] as const)('has no rate with %s', (_, given, currency) => {
    expect(accountRateOf(given, currency)).toBeNull();
  });
});

describe('viewSource rate and fee', () => {
  it('shows the account rate when the account paid in another currency', () => {
    const source = viewSource(
      row({ accountAmount: toMicros(-410) }),
      context({ accountCurrency: 'UAH' }),
    );

    expect(source.rate).toBe('1 USD = 41 UAH');
  });

  it('falls back to the base rate, or nothing in the base currency', () => {
    expect(
      viewSource(row({ fxRate: 0.5 }), context({ baseCurrency: 'EUR' })).rate,
    ).toBe('1 USD = 0.5 EUR');
    expect(viewSource(row({ fxRate: 0.5 }), context()).rate).toBeNull();
    expect(
      viewSource(row({ fxRate: 0 }), context({ baseCurrency: 'EUR' })).rate,
    ).toBeNull();
  });

  it('shows no fee when none was charged', () => {
    expect(viewSource(row(), context()).fee).toBeNull();
    expect(viewSource(row({ fee: toMicros(1) }), context()).fee).toBeNull();
  });

  it('shows a fee alone in its own currency', () => {
    const fee = viewSource(
      row({
        fee: toMicros(2),
        feeCurrency: 'USD',
        feeAccountAmount: toMicros(82),
      }),
      context(),
    ).fee;

    expect(fee).toContain('2');
    expect(fee).not.toContain('·');
  });

  it('adds what the account was charged for a fee in another currency', () => {
    const fee = viewSource(
      row({
        fee: toMicros(2),
        feeCurrency: 'USD',
        feeAccountAmount: toMicros(82),
      }),
      context({ accountCurrency: 'UAH' }),
    ).fee;

    expect(fee).toContain('·');
    expect(fee).toContain('82');
  });

  it('leaves the charged part out when it is not known', () => {
    expect(
      viewSource(
        row({ fee: toMicros(2), feeCurrency: 'USD' }),
        context({ accountCurrency: 'UAH' }),
      ).fee,
    ).not.toContain('·');
    expect(
      viewSource(
        row({
          fee: toMicros(2),
          feeCurrency: 'USD',
          feeAccountAmount: toMicros(82),
        }),
        context({ accountCurrency: null }),
      ).fee,
    ).not.toContain('·');
  });
});

describe('balanceBeforeLine', () => {
  it('takes the account movement and its fee off the balance', () => {
    const line = balanceBeforeLine(
      row({
        amount: toMicros(-10),
        accountAmount: toMicros(-400),
        feeAccountAmount: toMicros(-5),
      }),
      [reading('a', 1000)],
      'en',
    );

    expect(line).toContain('1,405');
  });

  it('falls back to the amount and the plain fee', () => {
    const line = balanceBeforeLine(
      row({ amount: toMicros(-10), fee: toMicros(1) }),
      [reading('a', 100)],
      'en',
    );

    expect(line).toContain('111');
  });

  it('reads a transfer on both sides', () => {
    const line = balanceBeforeLine(
      row({
        type: 'transfer',
        amount: toMicros(-10),
        counterAccountId: 'b',
        counterAmount: toMicros(10),
      }),
      [reading('a', 100), reading('b', 50)],
      'en',
    );

    expect(line).toContain('110');
    expect(line).toContain(' / ');
    expect(line).toContain('40');
  });

  it('treats an unknown received amount as no movement', () => {
    const line = balanceBeforeLine(
      row({ type: 'transfer', counterAccountId: 'b' }),
      [reading('b', 50)],
      'en',
    );

    expect(line).toContain('50');
  });

  it('is empty without a balance', () => {
    expect(balanceBeforeLine(row(), [], 'en')).toBeNull();
  });
});

describe('correctionMovement', () => {
  it('takes the row own amounts off the standing movement', () => {
    const standing = { movement: 100, counterMovement: 20 } as StandingAccount;

    expect(
      correctionMovement(
        standing,
        row({ accountAmount: 30, counterAmount: 5 }),
      ),
    ).toBe(85);
    expect(correctionMovement(null, row())).toBe(0);
  });
});

describe('viewReady', () => {
  const loaded = {
    row: row(),
    faces: [],
    tagRows: [],
    lines: [],
    groupId: null,
    siblings: undefined,
    balances: [],
  };

  it('is ready once everything the row needs has loaded', () => {
    expect(viewReady(loaded)).toBe(true);
    expect(viewReady({ ...loaded, groupId: 'g', siblings: [] })).toBe(true);
    expect(
      viewReady({
        ...loaded,
        row: row({ status: 'draft' }),
        balances: undefined,
      }),
    ).toBe(true);
  });

  it.each([
    ['no row', { row: null }],
    ['faces', { faces: undefined }],
    ['tags', { tagRows: undefined }],
    ['lines', { lines: undefined }],
    ['split siblings', { groupId: 'g' }],
    ['balances', { balances: undefined }],
  ] as const)('waits for %s', (_, missing) => {
    expect(viewReady({ ...loaded, ...missing })).toBe(false);
  });
});

describe('decorateDetails on a transfer', () => {
  const decor = (type: ViewedRow['type']): DecorContext =>
    ({
      row: row({ type }),
      split: false,
      mine: { color: '#111111', icon: null },
      counter: { color: '#222222', icon: null },
      tags: [],
      palette: { primary: '#000000' },
    }) as unknown as DecorContext;

  const detail = (id: string, value: string) => ({
    id,
    label: 'transactions.account' as const,
    value,
    icon: 'Wallet' as const,
  });

  it('paints each account in its own colour and leaves the icon plain', () => {
    const [account] = decorateDetails(
      [detail('account', 'Main → Savings')],
      decor('transfer'),
    );

    expect(account?.paint).toEqual(['#111111', '#222222']);
    expect(account?.tint).toBeUndefined();
  });

  it('paints both balances the same way', () => {
    const [before] = decorateDetails(
      [detail('balanceBefore', '€1.00 / €2.00')],
      decor('transfer'),
    );

    expect(before?.paint).toEqual(['#111111', '#222222']);
  });

  it('keeps one colour on an expense', () => {
    const [account] = decorateDetails(
      [detail('account', 'Main')],
      decor('expense'),
    );

    expect(account?.paint).toBeUndefined();
    expect(account?.tint).toBe('#111111');
  });
});
