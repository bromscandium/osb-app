import { describe, expect, it } from 'bun:test';

import {
  detailsOf,
  moneyDetailsOf,
  rateLine,
  whenDetailOf,
  type DetailSource,
} from '@/features/transactions/domain/details';

const source = (over: Partial<DetailSource> = {}): DetailSource => ({
  ownAmount: '12.00 EUR',
  baseAmount: null,
  received: null,
  fee: null,
  rate: null,
  account: 'Cash',
  balanceBefore: null,
  balanceAfter: null,
  category: 'Food',
  tags: null,
  when: '12 August 2026',
  status: 'Cleared',
  recurrence: null,
  note: null,
  ...over,
});

describe('the fields shown for one transaction', () => {
  it('leaves out what the transaction does not carry', () => {
    const ids = detailsOf(source()).map((row) => row.id);

    expect(ids).not.toContain('recurrence');
    expect(ids).toContain('account');
  });

  it('treats a blank string as nothing to show', () => {
    const ids = detailsOf(source({ note: '   ' })).map((row) => row.id);

    expect(ids).not.toContain('note');
  });

  it('opens on the category and puts the status under the sum', () => {
    const rows = detailsOf(source());
    const ids = rows.map((one) => one.id);

    expect(ids[0]).toBe('category');
    expect(ids.indexOf('status')).toBe(ids.indexOf('ownAmount') + 1);
  });

  it('keeps conversion and balances in their own card', () => {
    const full = source({
      baseAmount: '11.20 EUR',
      received: '480.00 UAH',
      rate: '40',
      balanceAfter: '100 UAH',
    });
    const main = detailsOf(full).map((row) => row.id);
    const money = moneyDetailsOf(full).map((row) => row.id);

    expect(money).toEqual(['baseAmount', 'received', 'rate', 'balanceAfter']);
    expect(main).not.toContain('rate');
    expect(main).not.toContain('when');
  });

  it('ends on the date alone', () => {
    expect(whenDetailOf(source()).map((row) => row.id)).toEqual(['when']);
  });

  it('shows nothing in the money card for a plain transaction', () => {
    expect(moneyDetailsOf(source())).toEqual([]);
  });

  it('gives every row a label and an icon', () => {
    for (const row of detailsOf(source())) {
      expect(row.label.length).toBeGreaterThan(0);
      expect(row.icon.length).toBeGreaterThan(0);
    }
  });
});

describe('the rate a transaction was charged at', () => {
  it('reads as one unit of the currency spent', () => {
    expect(rateLine('USD', 'UAH', 44.83, false)).toBe('1 USD = 44.83 UAH');
  });

  it('turns round when asked, so the other side reads plainly', () => {
    expect(rateLine('USD', 'UAH', 44.83, true)).toBe('1 UAH = 0.0223 USD');
  });

  it('stops at four decimals rather than printing the whole float', () => {
    const shown = rateLine('EUR', 'UAH', 1 / 3, false);

    expect(shown).toBe('1 EUR = 0.3333 UAH');
  });

  it('drops trailing zeros instead of padding to four', () => {
    expect(rateLine('EUR', 'USD', 1.5, false)).toBe('1 EUR = 1.5 USD');
  });
});
