import type { TransactionType } from '@/lib/db/schema/transactions';
import { resolvePeriod, type DatePeriod, type DateRange } from './period';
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
  period: DatePeriod;
  custom: DateRange;
  /** Absolute magnitudes, in whole currency units, ignoring sign. */
  minAmount: number | null;
  maxAmount: number | null;
  sortField: SortField;
  sortDirection: SortDirection;
}

export const emptyFilter = (): TransactionFilter => ({
  query: '',
  types: [],
  accountIds: [],
  categoryIds: [],
  tagIds: [],
  period: 'all',
  custom: { from: null, to: null },
  minAmount: null,
  maxAmount: null,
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

  // The amount is searchable too, so typing 342 finds a 342.60 purchase.
  const amount = Math.abs(row.amount / 1_000_000).toFixed(2);

  const haystack = normalise(
    [
      row.payeeName,
      row.categoryName,
      row.accountName,
      row.note,
      amount,
      ...row.tagNames,
    ]
      .filter(Boolean)
      .join(' '),
  );

  return words.every((word) => haystack.includes(word));
};

const withinAmount = (
  amount: number,
  min: number | null,
  max: number | null,
): boolean => {
  const magnitude = Math.abs(amount / 1_000_000);

  if (min !== null && magnitude < min) return false;
  if (max !== null && magnitude > max) return false;
  return true;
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
  today = new Date(),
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

  const range = resolvePeriod(filter.period, today, filter.custom);
  if (!withinRange(row.occurredAt, range.from, range.to)) return false;

  if (!withinAmount(row.amount, filter.minAmount, filter.maxAmount)) {
    return false;
  }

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
  today = new Date(),
): SearchableRow[] => {
  const matched = rows.filter((row) => matchesFilter(row, filter, today));
  const direction = filter.sortDirection === 'asc' ? 1 : -1;

  return matched.sort((a, b) => compare(a, b, filter.sortField) * direction);
};

export const activeFilterCount = (filter: TransactionFilter): number =>
  [
    filter.types.length > 0,
    filter.accountIds.length > 0,
    filter.categoryIds.length > 0,
    filter.tagIds.length > 0,
    filter.period !== 'all',
    filter.minAmount !== null || filter.maxAmount !== null,
  ].filter(Boolean).length;

export const isFilterActive = (filter: TransactionFilter): boolean =>
  activeFilterCount(filter) > 0 || filter.query.trim() !== '';

export const toggle = <T>(list: readonly T[], value: T): T[] =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
