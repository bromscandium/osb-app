import type { TransactionType } from '@/lib/db/schema/transactions';
import type { TransactionRow } from './grouping';

export const sortFields = ['date', 'amount'] as const;
export type SortField = (typeof sortFields)[number];

export const sortDirections = ['desc', 'asc'] as const;
export type SortDirection = (typeof sortDirections)[number];

export interface TransactionFilter {
  query: string;
  types: TransactionType[];
  accountIds: string[];
  categoryIds: string[];
  tagIds: string[];
  from: string | null;
  to: string | null;
  sortField: SortField;
  sortDirection: SortDirection;
}

export const emptyFilter = (): TransactionFilter => ({
  query: '',
  types: [],
  accountIds: [],
  categoryIds: [],
  tagIds: [],
  from: null,
  to: null,
  sortField: 'date',
  sortDirection: 'desc',
});

export interface SearchableRow extends TransactionRow {
  accountId: string;
  categoryId: string | null;
  tagNames: string[];
}

const normalise = (value: string): string =>
  value.toLocaleLowerCase().normalize('NFKD').trim();

/**
 * Every word in the query must appear somewhere in the row, in any field. That
 * makes "coffee mono" find a coffee bought on the Mono account without needing
 * to know which field holds which.
 */
export const matchesQuery = (row: SearchableRow, query: string): boolean => {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;

  const haystack = normalise(
    [
      row.payeeName,
      row.categoryName,
      row.accountName,
      row.note,
      ...row.tagNames,
    ]
      .filter(Boolean)
      .join(' '),
  );

  return words.every((word) => haystack.includes(word));
};

const withinRange = (
  occurredAt: string,
  from: string | null,
  to: string | null,
): boolean => {
  if (from && occurredAt < from) return false;
  if (to && occurredAt > to) return false;
  return true;
};

const includesAny = (
  selected: readonly string[],
  value: string | null,
): boolean => {
  if (selected.length === 0) return true;
  return value !== null && selected.includes(value);
};

export const matchesFilter = (
  row: SearchableRow,
  filter: TransactionFilter,
): boolean => {
  if (filter.types.length > 0 && !filter.types.includes(row.type)) return false;
  if (!includesAny(filter.accountIds, row.accountId)) return false;
  if (!includesAny(filter.categoryIds, row.categoryId)) return false;

  if (
    filter.tagIds.length > 0 &&
    !row.tagNames.some((tag) => filter.tagIds.includes(tag))
  ) {
    return false;
  }

  if (!withinRange(row.occurredAt, filter.from, filter.to)) return false;

  return matchesQuery(row, filter.query);
};

const compare = (
  a: SearchableRow,
  b: SearchableRow,
  field: SortField,
): number =>
  field === 'amount'
    ? a.amount - b.amount
    : a.occurredAt.localeCompare(b.occurredAt);

export const applyFilter = (
  rows: readonly SearchableRow[],
  filter: TransactionFilter,
): SearchableRow[] => {
  const matched = rows.filter((row) => matchesFilter(row, filter));
  const direction = filter.sortDirection === 'asc' ? 1 : -1;

  return matched.sort((a, b) => compare(a, b, filter.sortField) * direction);
};

export const activeFilterCount = (filter: TransactionFilter): number =>
  [
    filter.types.length > 0,
    filter.accountIds.length > 0,
    filter.categoryIds.length > 0,
    filter.tagIds.length > 0,
    filter.from !== null || filter.to !== null,
  ].filter(Boolean).length;

export const isFilterActive = (filter: TransactionFilter): boolean =>
  activeFilterCount(filter) > 0 || filter.query.trim() !== '';

export const toggle = <T>(list: readonly T[], value: T): T[] =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
