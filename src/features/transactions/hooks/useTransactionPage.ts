import { useMemo, useState } from 'react';
import { tagsIn, type RowTag } from '../domain/tag-line';

import { useAfterInteractions } from '@/hooks/useAfterInteractions';
import { useDebounced } from '@/hooks/useDebounced';
import { useLiveData } from '@/hooks/useLiveData';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import {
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
  'transaction_tags',
  'tags',
];
const COUNTED_TABLES = ['transactions'];

export interface TransactionPage {
  rows: (SearchableRow & { tags: RowTag[] })[];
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
    { enabled: settledIn },
  );

  const { data: accountRows } = useLiveData(
    () => accountListQuery(),
    ['accounts'],
  );

  const rows = useMemo<(SearchableRow & { tags: RowTag[] })[]>(
    () =>
      (data ?? []).map((row) => {
        const tags = tagsIn(row.tagLine);

        return { ...row, tags, tagNames: tags.map((tag) => tag.name) };
      }),
    [data],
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
