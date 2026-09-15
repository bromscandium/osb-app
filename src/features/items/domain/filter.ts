import type { SectionKind } from '@/features/transactions/domain/kind-sections';
import type { ItemOrder } from './order';

export interface ItemFilter {
  order: ItemOrder;
  kind: SectionKind;
  atLeast: number;
}

export const MOST_AT_LEAST = 999;

export const emptyItemFilter = (): ItemFilter => ({
  order: 'most',
  kind: 'expense',
  atLeast: 0,
});

export const activeItemFilterCount = (filter: ItemFilter): number => {
  const empty = emptyItemFilter();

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
