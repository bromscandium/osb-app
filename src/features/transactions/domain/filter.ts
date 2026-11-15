import type {
  TransactionStatus,
  TransactionType,
} from '@/lib/db/schema/transactions';
import { resolvePeriod, type DatePeriod, type DateRange } from './period';
import type { TransactionRow } from './grouping';

export interface TransactionFilter {
  query: string;
  types: TransactionType[];
  split: boolean;
  statuses: TransactionStatus[];
  accountIds: string[];
  categoryIds: string[];
  sourceAccountIds: string[];
  counterAccountIds: string[];
  tagIds: string[];
  period: DatePeriod;
  custom: DateRange;

  minAmount: number | null;
  maxAmount: number | null;
}

export const emptyFilter = (): TransactionFilter => ({
  query: '',
  types: [],
  split: false,
  statuses: [],
  accountIds: [],
  categoryIds: [],
  sourceAccountIds: [],
  counterAccountIds: [],
  tagIds: [],
  period: 'all',
  custom: { from: null, to: null },
  minAmount: null,
  maxAmount: null,
});

export interface SearchableRow extends TransactionRow {
  accountId: string;
  counterAccountId: string | null;
  categoryId: string | null;
  tagNames: string[];
  tagIds?: string[];
  status?: TransactionStatus;
  splitGroupId?: string | null;
  fee?: number | null;
  feeCurrency?: string | null;
  feeFxRate?: number | null;
}

const normalise = (value: string): string =>
  value.toLocaleLowerCase().normalize('NFKD').trim();

export const queryWords = (query: string): string[] =>
  normalise(query).split(/\s+/).filter(Boolean);

export const matchesQuery = (
  row: SearchableRow,
  query: string,
  words = queryWords(query),
): boolean => {
  if (words.length === 0) return true;

  const amount = Math.abs(row.amount / 1_000_000).toFixed(2);

  const haystack = normalise(
    [
      row.itemsLine,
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
  const value = amount / 1_000_000;

  if (min !== null && value < min) return false;
  if (max !== null && value > max) return false;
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

export interface PreparedFilter {
  words: string[];
  range: { from: string | null; to: string | null };
}

const matchesStatus = (
  row: SearchableRow,
  filter: TransactionFilter,
): boolean =>
  filter.statuses.length === 0 ||
  (row.status !== undefined && filter.statuses.includes(row.status));

const matchesTags = (row: SearchableRow, filter: TransactionFilter): boolean =>
  filter.tagIds.length === 0 ||
  row.tagIds === undefined ||
  row.tagIds.some((id) => filter.tagIds.includes(id));

const matchesTransfers = (
  row: SearchableRow,
  filter: TransactionFilter,
): boolean =>
  includesAny(filter.counterAccountIds, row.counterAccountId) &&
  (filter.sourceAccountIds.length === 0 ||
    (row.type === 'transfer' &&
      filter.sourceAccountIds.includes(row.accountId)));

const matchesFacets = (
  row: SearchableRow,
  filter: TransactionFilter,
): boolean => {
  if (filter.types.length > 0 && !filter.types.includes(row.type)) return false;
  if (filter.split && !row.splitGroupId) return false;
  if (!matchesStatus(row, filter)) return false;
  if (!includesAny(filter.accountIds, row.accountId)) return false;
  if (!includesAny(filter.categoryIds, row.categoryId)) return false;
  if (!matchesTransfers(row, filter)) return false;

  return matchesTags(row, filter);
};

export const matchesFilter = (
  row: SearchableRow,
  filter: TransactionFilter,
  today = new Date(),
  prepared?: PreparedFilter,
): boolean => {
  if (!matchesFacets(row, filter)) return false;

  const range =
    prepared?.range ?? resolvePeriod(filter.period, today, filter.custom);

  if (!withinRange(row.occurredAt, range.from, range.to)) return false;

  if (!withinAmount(row.amount, filter.minAmount, filter.maxAmount)) {
    return false;
  }

  return matchesQuery(row, filter.query, prepared?.words);
};

const newestFirst = (a: SearchableRow, b: SearchableRow): number =>
  b.occurredAt.localeCompare(a.occurredAt);

export const applyFilter = (
  rows: readonly SearchableRow[],
  filter: TransactionFilter,
  today = new Date(),
): SearchableRow[] => {
  const words = queryWords(filter.query);
  const range = resolvePeriod(filter.period, today, filter.custom);

  const matched = rows.filter((row) =>
    matchesFilter(row, filter, today, { words, range }),
  );

  return matched.sort(newestFirst);
};

export const searchesByName = (filter: TransactionFilter): boolean =>
  filter.query.trim().length > 0;

export const activeFilterCount = (filter: TransactionFilter): number =>
  [
    filter.types.length > 0 || filter.split,
    filter.statuses.length > 0,
    filter.accountIds.length > 0,
    filter.categoryIds.length > 0,
    filter.sourceAccountIds.length > 0,
    filter.counterAccountIds.length > 0,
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
