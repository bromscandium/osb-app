import { describe, expect, it } from 'bun:test';

import {
  groupByKind,
  SECTION_KINDS,
} from '@/features/transactions/domain/kind-sections';

const row = (type: 'expense' | 'income' | 'transfer' | 'opening') => ({ type });

describe('groupByKind', () => {
  it('orders the sections the way the form does', () => {
    expect(SECTION_KINDS).toEqual(['expense', 'income', 'transfer']);
  });

  it('splits rows into the kind each belongs to', () => {
    const sections = groupByKind([
      row('expense'),
      row('income'),
      row('expense'),
    ]);

    expect(sections.map((section) => section.kind)).toEqual([
      'expense',
      'income',
    ]);
    expect(sections[0]?.rows).toHaveLength(2);
  });

  it('drops a kind nothing belongs to', () => {
    expect(groupByKind([row('income')])).toHaveLength(1);
  });

  it('keeps every kind when asked to', () => {
    expect(groupByKind([row('income')], { keepEmpty: true })).toHaveLength(3);
  });

  it('leaves transfers out when the caller has no use for them', () => {
    const sections = groupByKind([row('transfer'), row('expense')], {
      includeTransfers: false,
    });

    expect(sections.map((section) => section.kind)).toEqual(['expense']);
  });

  it('ignores a type that is not one of the three', () => {
    expect(groupByKind([row('opening')])).toHaveLength(0);
  });

  it('finds nothing in nothing', () => {
    expect(groupByKind([])).toEqual([]);
  });
});
