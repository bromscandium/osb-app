import type { SectionKind } from '@/features/transactions/domain/kind-sections';
import { inOrder, type Compare, type Ordered, type PayeeOrder } from './order';

export interface PayeeFilter {
  order: PayeeOrder;
  kind: SectionKind;
  atLeast: number;
}

export const MOST_AT_LEAST = 999;

export const emptyPayeeFilter = (): PayeeFilter => ({
  order: 'most',
  kind: 'expense',
  atLeast: 0,
});

export const activePayeeFilterCount = (filter: PayeeFilter): number => {
  const empty = emptyPayeeFilter();

  return (
    Number(filter.order !== empty.order) +
    Number(filter.kind !== empty.kind) +
    Number(filter.atLeast !== empty.atLeast)
  );
};

export const readAtLeast = (typed: string): number => {
  const held = Math.trunc(Number(typed));

  if (!Number.isFinite(held) || held < 0) return 0;

  return Math.min(MOST_AT_LEAST, held);
};

export interface Countable extends Ordered {
  expenseUsage: number;
  incomeUsage: number;
  transferUsage: number;
  defaultCategoryName: string | null;
}

const usedIn = (row: Countable, kind: SectionKind): number =>
  kind === 'income'
    ? row.incomeUsage
    : kind === 'transfer'
      ? row.transferUsage
      : row.expenseUsage;

export const keptPayees = <Row extends Countable>(
  rows: readonly Row[],
  filter: PayeeFilter,
  query: string,
  compare: Compare,
): Row[] => {
  const needle = query.trim().toLowerCase();

  const held = rows.filter((row) => {
    const used = usedIn(row, filter.kind);

    if (row.usage > 0 && used === 0) return false;
    if (used < filter.atLeast) return false;

    if (!needle) return true;

    return `${row.name} ${row.defaultCategoryName ?? ''}`
      .toLowerCase()
      .includes(needle);
  });

  return inOrder(held, filter.order, compare);
};
