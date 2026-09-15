import { useRouter } from 'expo-router';

import { emptyFilter } from '@/features/transactions/domain/filter';
import type { DayRange } from '@/features/reports/domain/report-period';
import type { TransactionType } from '@/lib/db/schema/transactions';
import { useFilterStore } from '@/store/filters';

export interface DrillDown {
  range: DayRange;
  accountIds?: string[];
  categoryIds?: string[];
  types?: TransactionType[];
  query?: string;
}

export const useDrillDown = () => {
  const router = useRouter();
  const setFilter = useFilterStore((state) => state.setFilter);

  return (into: DrillDown) => {
    setFilter({
      ...emptyFilter(),
      period: 'custom',
      custom: { from: into.range.from, to: into.range.to },
      accountIds: into.accountIds ?? [],
      categoryIds: into.categoryIds ?? [],
      types: into.types ?? [],
      query: into.query ?? '',
    });

    router.push('/');
  };
};
