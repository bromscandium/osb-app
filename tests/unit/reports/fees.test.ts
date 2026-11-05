import { describe, expect, it } from 'bun:test';

import { feeReport, type FeeRow } from '@/features/reports/domain/fees';
import { toMicros } from '@/lib/money';

const row = (overrides: Partial<FeeRow> = {}): FeeRow => ({
  type: 'expense',
  accountId: 'card',
  accountName: 'Card',
  currency: 'UAH',
  fee: Number(toMicros(2)),
  feeCurrency: 'UAH',
  feeFxRate: 1,
  ...overrides,
});

describe('feeReport', () => {
  it('sums fees in the base currency', () => {
    const report = feeReport(
      [
        row(),
        row({ fee: Number(toMicros(1)), feeCurrency: 'USD', feeFxRate: 41 }),
      ],
      'UAH',
    );

    expect(report.total).toBe(toMicros(43));
  });

  it('skips rows without a fee', () => {
    const report = feeReport([row({ fee: null }), row({ fee: 0 })], 'UAH');

    expect(report.total).toBe(toMicros(0));
    expect(report.byAccount).toEqual([]);
    expect(report.byType).toEqual([]);
  });

  it('breaks fees down by account and by type, largest first', () => {
    const report = feeReport(
      [
        row(),
        row({ type: 'transfer', fee: Number(toMicros(15)) }),
        row({ accountId: 'cash', accountName: 'Cash', type: 'income' }),
      ],
      'UAH',
    );

    expect(report.byAccount.map((entry) => [entry.key, entry.count])).toEqual([
      ['card', 2],
      ['cash', 1],
    ]);
    expect(report.byAccount[0]?.total).toBe(toMicros(17));
    expect(report.byType.map((entry) => entry.key)).toEqual([
      'transfer',
      'expense',
      'income',
    ]);
    expect(report.byType[0]?.titleKey).toBe('transactions.type.transfer');
  });
});
