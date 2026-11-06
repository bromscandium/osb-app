import { describe, expect, it } from 'bun:test';

import {
  categoryPickerSections,
  countCategories,
  toCategorySections,
} from '@/features/categories/domain/tree';
import { OTHER_CATEGORY_IDS } from '@/features/categories/domain/system';
import type { Category } from '@/lib/db';

const category = (overrides: Partial<Category> & { id: string }): Category => ({
  name: overrides.id,
  kind: 'expense',
  parentId: null,
  icon: null,
  color: null,
  description: null,
  archived: false,
  sortOrder: 0,
  ...overrides,
});

describe('toCategorySections', () => {
  it('returns nothing for an empty list', () => {
    expect(toCategorySections([])).toEqual([]);
  });

  it('groups children under their parent', () => {
    const sections = toCategorySections([
      category({ id: 'food', name: 'Food' }),
      category({ id: 'coffee', name: 'Coffee', parentId: 'food' }),
      category({ id: 'lunch', name: 'Lunch', parentId: 'food' }),
    ]);

    expect(sections).toHaveLength(1);
    expect(sections[0]?.title).toBe('Food');
    expect(sections[0]?.data.map((row) => row.category.name)).toEqual([
      'Coffee',
      'Lunch',
    ]);
  });

  it('keeps a root with no children as an empty section', () => {
    const sections = toCategorySections([
      category({ id: 'rent', name: 'Rent' }),
    ]);
    expect(sections[0]?.data).toEqual([]);
  });

  it('orders by sortOrder, then by name', () => {
    const sections = toCategorySections([
      category({ id: 'b', name: 'Bravo', sortOrder: 1 }),
      category({ id: 'a', name: 'Alpha', sortOrder: 0 }),
      category({ id: 'c', name: 'Charlie', sortOrder: 0 }),
    ]);

    expect(sections.map((s) => s.title)).toEqual(['Alpha', 'Charlie', 'Bravo']);
  });

  it('hides archived categories, parents and children alike', () => {
    const sections = toCategorySections([
      category({ id: 'food', name: 'Food' }),
      category({ id: 'coffee', name: 'Coffee', parentId: 'food' }),
      category({ id: 'old', name: 'Old', parentId: 'food', archived: true }),
      category({ id: 'gone', name: 'Gone', archived: true }),
    ]);

    expect(sections).toHaveLength(1);
    expect(sections[0]?.data.map((row) => row.category.name)).toEqual([
      'Coffee',
    ]);
  });

  it('drops children whose parent is archived rather than promoting them', () => {
    const sections = toCategorySections([
      category({ id: 'food', name: 'Food', archived: true }),
      category({ id: 'coffee', name: 'Coffee', parentId: 'food' }),
    ]);

    expect(sections).toEqual([]);
  });
});

describe('countCategories', () => {
  it('counts only what is not archived', () => {
    expect(
      countCategories([
        category({ id: 'a' }),
        category({ id: 'b' }),
        category({ id: 'c', archived: true }),
      ]),
    ).toBe(2);
  });
});

describe('categoryPickerSections', () => {
  const pick = (all: Category[]) =>
    categoryPickerSections(all, 'expense', (_id, name) => name);

  it('never offers a parent as a choice of its own', () => {
    const sections = pick([
      category({ id: 'food', name: 'Food' }),
      category({ id: 'coffee', name: 'Coffee', parentId: 'food' }),
    ]);

    expect(sections[0]?.title).toBe('Food');
    expect(sections[0]?.data.map((option) => option.value)).toEqual(['coffee']);
  });

  it('offers a category with no children as its own choice', () => {
    const sections = pick([category({ id: 'food', name: 'Їжа' })]);

    expect(sections[0]?.data.map((option) => option.value)).toEqual(['food']);
  });

  it('makes an exception for the system other category', () => {
    const sections = pick([
      category({ id: OTHER_CATEGORY_IDS.expense, name: 'Other' }),
    ]);

    expect(sections[0]?.data.map((option) => option.value)).toEqual([
      OTHER_CATEGORY_IDS.expense,
    ]);
  });

  it('indents a grandchild past its parent', () => {
    const sections = pick([
      category({ id: 'food', name: 'Food' }),
      category({ id: 'coffee', name: 'Coffee', parentId: 'food' }),
      category({ id: 'latte', name: 'Latte', parentId: 'coffee' }),
    ]);

    expect(sections[0]?.data.map((option) => option.label)).toEqual([
      'Coffee',
      '  Latte',
    ]);
  });
});
