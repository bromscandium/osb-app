import { describe, expect, it } from 'bun:test';

import {
  CSV_COLUMNS,
  EXPORT_FORMAT,
  EXPORT_VERSION,
  isExportBundle,
  parseCsvLine,
  toCsv,
  type CsvRow,
} from '@/features/data/domain/export-format';
import {
  ACTIVE_TRANSACTION,
  TRASHED_TRANSACTION,
  isActive,
  mapAccountGroup,
  mapTransactionType,
} from '@/features/data/domain/fydb-mapping';
import { groupByDay } from '@/features/transactions/domain/grouping';
import { fromMicros, toMicros } from '@/lib/money';

const csvRow = (overrides: Partial<CsvRow> = {}): CsvRow => ({
  date: '2026-08-03T09:12:44.000Z',
  type: 'expense',
  amount: toMicros(-85),
  currency: 'UAH',
  account: 'Mono black',
  counterAccount: '',
  category: 'Coffee',
  payee: 'Aroma Kava',
  note: '',
  fee: null,
  feeCurrency: '',
  ...overrides,
});

describe('CSV', () => {
  it('writes the fee and its currency in the last two columns', () => {
    const [, line] = toCsv([
      csvRow({ fee: toMicros(2.5), feeCurrency: 'USD' }),
    ]).split('\n');
    const cells = parseCsvLine(line ?? '');

    expect(cells.at(-2)).toBe('2.50');
    expect(cells.at(-1)).toBe('USD');
  });

  it('leaves the fee columns empty without a fee', () => {
    const [, line] = toCsv([csvRow()]).split('\n');

    expect(parseCsvLine(line ?? '').slice(-2)).toEqual(['', '']);
  });

  it('writes a header matching the documented columns', () => {
    expect(toCsv([]).trim()).toBe(CSV_COLUMNS.join(','));
  });

  it('writes decimal amounts, not micro-units', () => {
    expect(toCsv([csvRow()])).toContain('-85.00');
    expect(toCsv([csvRow()])).not.toContain('-85000000');
  });

  it('quotes a cell containing a comma', () => {
    const line = toCsv([csvRow({ note: 'lunch, twice' })]).split('\n')[1] ?? '';
    expect(line).toContain('"lunch, twice"');
    expect(parseCsvLine(line)[8]).toBe('lunch, twice');
  });

  it('escapes an embedded quote by doubling it', () => {
    const line = toCsv([csvRow({ payee: 'The "Bar"' })]).split('\n')[1] ?? '';
    expect(parseCsvLine(line)[7]).toBe('The "Bar"');
  });

  it('survives a newline inside a cell without losing the field count', () => {
    const line = toCsv([csvRow({ note: 'a\nb' })]).split('\n')[1] ?? '';
    expect(line.startsWith('2026-08-03')).toBe(true);
  });

  it('round-trips an ordinary row', () => {
    const line = toCsv([csvRow()]).split('\n')[1] ?? '';
    const cells = parseCsvLine(line);

    expect(cells).toHaveLength(CSV_COLUMNS.length);
    expect(cells[4]).toBe('Mono black');
    expect(cells[6]).toBe('Coffee');
  });
});

describe('isExportBundle', () => {
  const bundle = {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    transactions: [],
    accounts: [],
  };

  it('accepts a bundle of the expected shape', () => {
    expect(isExportBundle(bundle)).toBe(true);
  });

  it('rejects anything that is not one', () => {
    expect(isExportBundle(null)).toBe(false);
    expect(isExportBundle({})).toBe(false);
    expect(isExportBundle({ ...bundle, format: 'something-else' })).toBe(false);
    expect(isExportBundle({ ...bundle, transactions: 'no' })).toBe(false);
  });
});

describe('Bluecoins mapping', () => {
  it('treats 6 as active and 5 as trashed, not 0 and 1', () => {
    expect(ACTIVE_TRANSACTION).toBe(6);
    expect(TRASHED_TRANSACTION).toBe(5);

    expect(isActive(6)).toBe(true);
    expect(isActive(5)).toBe(false);
    expect(isActive(0)).toBe(false);
    expect(isActive(1)).toBe(false);
    expect(isActive(null)).toBe(false);
  });

  it('maps the four transaction types', () => {
    expect(mapTransactionType(2)).toBe('opening');
    expect(mapTransactionType(3)).toBe('expense');
    expect(mapTransactionType(4)).toBe('income');
    expect(mapTransactionType(5)).toBe('transfer');
  });

  it('returns null for an unknown type rather than guessing', () => {
    expect(mapTransactionType(99)).toBeNull();
  });

  it('maps accounting groups and falls back to unaccounted', () => {
    expect(mapAccountGroup(1)).toBe('asset');
    expect(mapAccountGroup(2)).toBe('liability');
    expect(mapAccountGroup(0)).toBe('unaccounted');
    expect(mapAccountGroup(42)).toBe('unaccounted');
  });
});

describe('groupByDay', () => {
  const row = (
    id: string,
    occurredAt: string,
    amount: number,
    type = 'expense',
  ) =>
    ({
      id,
      type,
      amount,
      currency: 'UAH',
      occurredAt,
      note: null,
      accountName: 'Cash',
      categoryName: null,
      itemsLine: null,
    }) as Parameters<typeof groupByDay>[0][number];

  it('returns nothing for an empty list', () => {
    expect(groupByDay([], 'UAH')).toEqual([]);
  });

  it('groups by calendar day and orders newest first', () => {
    const sections = groupByDay(
      [
        row('a', '2026-08-01T10:00:00.000Z', toMicros(-10)),
        row('b', '2026-08-03T10:00:00.000Z', toMicros(-20)),
        row('c', '2026-08-03T18:00:00.000Z', toMicros(-5)),
      ],
      'UAH',
    );

    expect(sections.map((s) => s.date)).toEqual(['2026-08-03', '2026-08-01']);
    expect(sections[0]?.data.map((r) => r.id)).toEqual(['c', 'b']);
  });

  it('counts what the day holds', () => {
    const sections = groupByDay(
      [
        row('a', '2026-08-03T10:00:00.000Z', toMicros(-20)),
        row('b', '2026-08-03T11:00:00.000Z', toMicros(-5)),
        row('c', '2026-08-01T11:00:00.000Z', toMicros(-5)),
      ],
      'UAH',
    );

    expect(sections.map((section) => section.count)).toEqual([2, 1]);
  });

  it('counts an opening balance it does not total', () => {
    const sections = groupByDay(
      [
        row('a', '2026-08-03T10:00:00.000Z', toMicros(-20)),
        row('b', '2026-08-03T09:00:00.000Z', toMicros(100000), 'opening'),
      ],
      'UAH',
    );

    expect(sections[0]?.count).toBe(2);
    expect(fromMicros(sections[0]?.total ?? toMicros(0))).toBe(-20);
  });

  it('totals the day', () => {
    const sections = groupByDay(
      [
        row('a', '2026-08-03T10:00:00.000Z', toMicros(-20)),
        row('b', '2026-08-03T11:00:00.000Z', toMicros(50), 'income'),
      ],
      'UAH',
    );

    expect(fromMicros(sections[0]?.total ?? toMicros(0))).toBe(30);
  });

  it('excludes opening balances from the daily total', () => {
    const sections = groupByDay(
      [
        row('a', '2026-08-03T10:00:00.000Z', toMicros(-20)),
        row('b', '2026-08-03T09:00:00.000Z', toMicros(100000), 'opening'),
      ],
      'UAH',
    );

    expect(fromMicros(sections[0]?.total ?? toMicros(0))).toBe(-20);
  });

  it('totals a mixed-currency day in the base currency', () => {
    const inCurrency = (
      base: Parameters<typeof groupByDay>[0][number],
      currency: string,
      fxRate: number,
    ) => ({ ...base, currency, fxRate });

    const sections = groupByDay(
      [
        inCurrency(
          row('a', '2026-08-03T10:00:00.000Z', toMicros(-10)),
          'EUR',
          1,
        ),
        inCurrency(
          row('b', '2026-08-03T11:00:00.000Z', toMicros(-500)),
          'UAH',
          0.02,
        ),
      ],
      'EUR',
    );

    expect(fromMicros(sections[0]?.total ?? toMicros(0))).toBe(-20);
  });
});

describe('a day that holds a transfer', () => {
  const row = (
    id: string,
    occurredAt: string,
    amount: number,
    type = 'expense',
  ) =>
    ({
      id,
      type,
      amount,
      currency: 'UAH',
      occurredAt,
      note: null,
      accountName: 'Cash',
      categoryName: null,
      itemsLine: null,
    }) as Parameters<typeof groupByDay>[0][number];

  it('counts the transfer but leaves it out of the total', () => {
    const sections = groupByDay(
      [
        row('spent', '2026-08-03T10:00:00.000Z', toMicros(-20)),
        row('moved', '2026-08-03T11:00:00.000Z', toMicros(-500), 'transfer'),
      ],
      'UAH',
    );

    expect(sections[0]?.count).toBe(2);
    expect(Number(sections[0]?.total)).toBe(toMicros(-20));
  });
});
