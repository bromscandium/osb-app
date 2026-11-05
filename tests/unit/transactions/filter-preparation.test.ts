import { describe, expect, it } from 'bun:test';

import {
  applyFilter,
  emptyFilter,
  matchesQuery,
  queryWords,
  type SearchableRow,
} from '@/features/transactions/domain/filter';
import { searchableRow } from '../../fixtures/transactions';

const base = searchableRow.params({
  id: 'tx',
  occurredAt: '2026-08-03T10:00:00.000Z',
  accountName: 'Cash',
  categoryName: 'Groceries',
  itemsLine: 'Silpo',
  accountId: 'a',
  categoryId: 'c',
});

const row = (overrides: Partial<SearchableRow> = {}): SearchableRow =>
  base.build(overrides);

describe('query preparation', () => {
  it('splits a query into the words it is looking for', () => {
    expect(queryWords('  Silpo   Groceries ')).toEqual(['silpo', 'groceries']);
    expect(queryWords('   ')).toEqual([]);
  });

  it('matches the same whether the words are prepared or not', () => {
    const entry = row();

    for (const query of ['silpo', 'groceries cash', 'нема', '85']) {
      expect(matchesQuery(entry, query)).toBe(
        matchesQuery(entry, query, queryWords(query)),
      );
    }
  });

  it('filters identically to matching each row on its own', () => {
    const rows = [
      row({ id: '1', itemsLine: 'Silpo' }),
      row({ id: '2', itemsLine: 'ATB' }),
      row({ id: '3', itemsLine: null, note: 'silpo delivery' }),
    ];

    const filter = { ...emptyFilter(), query: 'silpo' };
    const matched = applyFilter(rows, filter, new Date('2026-08-04'));

    expect(matched.map((entry) => entry.id).sort()).toEqual(['1', '3']);
  });
});
