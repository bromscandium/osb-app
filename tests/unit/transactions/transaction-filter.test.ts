import { describe, expect, it } from 'bun:test';

import {
  activeFilterCount,
  applyFilter,
  emptyFilter,
  isFilterActive,
  matchesFilter,
  matchesQuery,
  searchesByName,
  toggle,
  type SearchableRow,
} from '@/features/transactions/domain/filter';
import { toMicros } from '@/lib/money';
import { searchableRow } from '../../fixtures/transactions';

const base = searchableRow.params({ id: 'tx-1' });

const row = (overrides: Partial<SearchableRow> = {}): SearchableRow =>
  base.build(overrides);

describe('matchesQuery', () => {
  it('matches everything when the query is empty', () => {
    expect(matchesQuery(row(), '')).toBe(true);
    expect(matchesQuery(row(), '   ')).toBe(true);
  });

  it('searches the payee, category, account and note together', () => {
    expect(matchesQuery(row(), 'aroma')).toBe(true);
    expect(matchesQuery(row(), 'coffee')).toBe(true);
    expect(matchesQuery(row(), 'mono')).toBe(true);
    expect(matchesQuery(row({ note: 'with Sasha' }), 'sasha')).toBe(true);
  });

  it('ignores case', () => {
    expect(matchesQuery(row(), 'AROMA KAVA')).toBe(true);
  });

  it('requires every word, but not their order or field', () => {
    expect(matchesQuery(row(), 'coffee mono')).toBe(true);
    expect(matchesQuery(row(), 'mono coffee')).toBe(true);
    expect(matchesQuery(row(), 'coffee revolut')).toBe(false);
  });

  it('searches tags', () => {
    expect(matchesQuery(row({ tagNames: ['work'] }), 'work')).toBe(true);
  });

  it('does not fall over on null fields', () => {
    expect(
      matchesQuery(
        row({ payeeName: null, categoryName: null, note: null }),
        'mono',
      ),
    ).toBe(true);
  });
});

describe('matchesFilter', () => {
  const base = emptyFilter();

  it('accepts everything by default', () => {
    expect(matchesFilter(row(), base)).toBe(true);
  });

  it('reads the amount range with its sign, not its size', () => {
    const spent = row({ amount: Number(toMicros(-300)) });

    expect(matchesFilter(spent, { ...base, minAmount: 100 })).toBe(false);
    expect(
      matchesFilter(spent, { ...base, minAmount: -500, maxAmount: -100 }),
    ).toBe(true);
  });

  it('filters by type', () => {
    expect(matchesFilter(row(), { ...base, types: ['expense'] })).toBe(true);
    expect(matchesFilter(row(), { ...base, types: ['income'] })).toBe(false);
  });

  it('filters by account and category', () => {
    expect(matchesFilter(row(), { ...base, accountIds: ['account-1'] })).toBe(
      true,
    );
    expect(matchesFilter(row(), { ...base, accountIds: ['account-2'] })).toBe(
      false,
    );
    expect(matchesFilter(row(), { ...base, categoryIds: ['category-2'] })).toBe(
      false,
    );
  });

  it('excludes an uncategorised row when a category filter is set', () => {
    expect(
      matchesFilter(row({ categoryId: null }), {
        ...base,
        categoryIds: ['category-1'],
      }),
    ).toBe(false);
  });

  it('filters by tag', () => {
    expect(
      matchesFilter(row({ tagNames: ['work'] }), { ...base, tagIds: ['work'] }),
    ).toBe(true);
    expect(matchesFilter(row(), { ...base, tagIds: ['work'] })).toBe(false);
  });

  it('filters by a custom date range, inclusive of the bounds', () => {
    const custom = {
      from: '2026-08-03T00:00:00.000Z',
      to: '2026-08-03T23:59:59.999Z',
    };

    expect(matchesFilter(row(), { ...base, period: 'custom', custom })).toBe(
      true,
    );
    expect(
      matchesFilter(row({ occurredAt: '2026-08-04T10:00:00.000Z' }), {
        ...base,
        period: 'custom',
        custom,
      }),
    ).toBe(false);
  });

  it('combines filters with AND', () => {
    expect(
      matchesFilter(row(), {
        ...base,
        types: ['expense'],
        accountIds: ['account-1'],
        query: 'coffee',
      }),
    ).toBe(true);

    expect(
      matchesFilter(row(), {
        ...base,
        types: ['expense'],
        accountIds: ['account-2'],
        query: 'coffee',
      }),
    ).toBe(false);
  });
});

describe('applyFilter', () => {
  const rows = [
    row({
      id: 'a',
      occurredAt: '2026-08-01T10:00:00.000Z',
      amount: toMicros(-10),
    }),
    row({
      id: 'b',
      occurredAt: '2026-08-03T10:00:00.000Z',
      amount: toMicros(-50),
    }),
    row({
      id: 'c',
      occurredAt: '2026-08-02T10:00:00.000Z',
      amount: toMicros(-30),
    }),
  ];

  it('sorts by date descending by default', () => {
    expect(applyFilter(rows, emptyFilter()).map((r) => r.id)).toEqual([
      'b',
      'c',
      'a',
    ]);
  });

  it('sorts by date ascending', () => {
    expect(
      applyFilter(rows, { ...emptyFilter(), sortDirection: 'asc' }).map(
        (r) => r.id,
      ),
    ).toEqual(['a', 'c', 'b']);
  });

  it('sorts by amount, remembering expenses are negative', () => {
    expect(
      applyFilter(rows, { ...emptyFilter(), sortField: 'amount' }).map(
        (r) => r.id,
      ),
    ).toEqual(['a', 'c', 'b']);
  });

  it('does not mutate the input', () => {
    const input = [...rows];
    applyFilter(input, emptyFilter());
    expect(input.map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });

  it('returns nothing when nothing matches', () => {
    expect(applyFilter(rows, { ...emptyFilter(), query: 'zzz' })).toEqual([]);
  });
});

describe('filter state helpers', () => {
  it('counts only the categories of filter that are set', () => {
    expect(activeFilterCount(emptyFilter())).toBe(0);
    expect(activeFilterCount({ ...emptyFilter(), types: ['expense'] })).toBe(1);
    expect(
      activeFilterCount({
        ...emptyFilter(),
        types: ['expense'],
        accountIds: ['a'],
        period: 'thisMonth',
      }),
    ).toBe(3);
  });

  it('does not count the query as a filter, but does count it as activity', () => {
    const withQuery = { ...emptyFilter(), query: 'coffee' };

    expect(activeFilterCount(withQuery)).toBe(0);
    expect(isFilterActive(withQuery)).toBe(true);
    expect(isFilterActive(emptyFilter())).toBe(false);
  });

  it('toggles a value in and out of a list', () => {
    expect(toggle(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggle(['a', 'b'], 'a')).toEqual(['b']);
  });
});

describe('when a filter needs the names joined in', () => {
  it('does not when nothing is typed', () => {
    expect(searchesByName(emptyFilter())).toBe(false);
    expect(searchesByName({ ...emptyFilter(), query: '   ' })).toBe(false);
  });

  it('does as soon as something is', () => {
    expect(searchesByName({ ...emptyFilter(), query: 'silpo' })).toBe(true);
  });

  it('does not for a filter that only picks by id', () => {
    expect(searchesByName({ ...emptyFilter(), categoryIds: ['c1'] })).toBe(
      false,
    );
  });
});
