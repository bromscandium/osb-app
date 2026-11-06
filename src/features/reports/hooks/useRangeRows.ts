import { useEffect, useMemo } from 'react';

import type { CategoryRow } from '@/features/calendar/domain/by-category';
import {
  forgetRanges,
  rangeKey,
  recall,
  remember,
} from '@/features/reports/domain/range-cache';
import { useLiveData } from '@/hooks/useLiveData';
import { onTableChange } from '@/lib/db/changes';
import { transactionsBetweenQuery } from '@/lib/db/repositories/transactions';

const LEDGER = [
  'transactions',
  'accounts',
  'categories',
  'items',
  'transaction_items',
];

interface Stamped {
  key: string;
  rows: CategoryRow[];
}

export const useRangeRows = (
  from: string,
  to: string,
  enabled = true,
): CategoryRow[] | undefined => {
  const key = rangeKey(from, to);

  const { data } = useLiveData<Stamped>(
    () =>
      transactionsBetweenQuery(from, to).then((rows): Stamped => ({
        key,
        rows: rows as CategoryRow[],
      })),
    LEDGER,
    [from, to],
    { enabled: enabled },
  );

  useEffect(() => {
    const stop = onTableChange((tables) => {
      if (LEDGER.some((table) => tables.has(table))) forgetRanges();
    });

    return stop;
  }, []);

  useEffect(() => {
    if (data && data.key === key) remember(key, data.rows);
  }, [data, key]);

  return useMemo(
    () => (data?.key === key ? data.rows : recall<CategoryRow[]>(key)),
    [data, key],
  );
};
