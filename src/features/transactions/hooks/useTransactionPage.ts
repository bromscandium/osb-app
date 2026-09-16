import { useMemo, useState } from 'react';

import { useAfterInteractions } from '@/hooks/useAfterInteractions';
import { useDebounced } from '@/hooks/useDebounced';
import { useLiveData } from '@/hooks/useLiveData';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import {
  tagNamesForQuery,
  transactionCountQuery,
  transactionPageQuery,
} from '@/lib/db/repositories/transactions';
import {
  searchesByName,
  type SearchableRow,
  type TransactionFilter,
} from '../domain/filter';
import { restingFilter, warmedPage } from '../domain/warm-page';

export interface AccountFace {
  name: string;
  icon: string | null;
  color: string | null;
}

const NAMED_TABLES = [
  'transactions',
  'accounts',
  'categories',
  'items',
  'transaction_items',
];
const COUNTED_TABLES = ['transactions'];

export interface TransactionPage {
  rows: SearchableRow[];
  loading: boolean;
  total: number;
  accountNames: Map<string, string>;
  accountsById: Map<string, AccountFace>;
  limit: number;
  showMore: () => void;
}

export const useTransactionPage = (
  filter: TransactionFilter,
  pageSize: number,
): TransactionPage => {
  const [limit, setLimit] = useState(pageSize);
  const settledIn = useAfterInteractions();

  const settled = useDebounced(filter);
  const filterKey = JSON.stringify(settled);

  const [seen, setSeen] = useState(settled);
  if (seen !== settled) {
    setSeen(settled);
    setLimit(pageSize);
  }

  const { data: fetched } = useLiveData(
    () => transactionPageQuery({ filter: settled, limit }),
    NAMED_TABLES,
    [filterKey, limit],
  );

  const [warmed] = useState(() =>
    restingFilter(settled) ? warmedPage() : null,
  );

  const data = fetched ?? warmed ?? undefined;

  const { data: totals } = useLiveData(
    () => transactionCountQuery(settled),
    searchesByName(settled) ? NAMED_TABLES : COUNTED_TABLES,
    [filterKey],
    settledIn,
  );

  const pageIds = useMemo(() => (data ?? []).map((row) => row.id), [data]);
  const idsKey = pageIds.join(',');

  const { data: tagRows } = useLiveData(
    () => tagNamesForQuery(pageIds),
    ['transaction_tags', 'tags'],
    [idsKey],
    settledIn,
  );

  const { data: accountRows } = useLiveData(
    () => accountListQuery(),
    ['accounts'],
  );

  const tagsByTransaction = useMemo(() => {
    const grouped = new Map<string, string[]>();

    for (const row of tagRows ?? []) {
      const names = grouped.get(row.transactionId) ?? [];
      names.push(row.name);
      grouped.set(row.transactionId, names);
    }

    return grouped;
  }, [tagRows]);

  const rows = useMemo<SearchableRow[]>(
    () =>
      (data ?? []).map((row) => ({
        ...row,
        tagNames: tagsByTransaction.get(row.id) ?? [],
      })),
    [data, tagsByTransaction],
  );

  const accountNames = useMemo(
    () => new Map((accountRows ?? []).map((row) => [row.id, row.name])),
    [accountRows],
  );

  const accountsById = useMemo(
    () =>
      new Map(
        (accountRows ?? []).map((row) => [
          row.id,
          { name: row.name, icon: row.icon, color: row.color },
        ]),
      ),
    [accountRows],
  );

  return {
    rows,
    loading: data === undefined,
    total: totals?.[0]?.total ?? 0,
    accountNames,
    accountsById,
    limit,
    showMore: () => setLimit((current) => current + pageSize),
  };
};
