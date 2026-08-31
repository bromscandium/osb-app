import type { SectionKind } from '@/features/transactions/domain/kind-sections';
import type { PayeeOrder } from './order';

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
