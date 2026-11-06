import { useLiveData } from '@/hooks/useLiveData';
import {
  accountFacesQuery,
  accountListQuery,
  balancesAfterQuery,
} from '@/lib/db/repositories/accounts';
import { itemsForQuery } from '@/lib/db/repositories/items';
import {
  splitGroupQuery,
  tagNamesForQuery,
  transactionQuery,
} from '@/lib/db/repositories/transactions';
import { heldRow, heldTags } from '@/features/transactions/domain/held-row';
import {
  ledgerPointOf,
  ownAccountIds,
  viewReady,
  type ViewedRow,
} from '@/features/transactions/domain/view-details';
import { useOpenedIn } from '@/features/transactions/hooks/useOpenedIn';

const useViewedAccounts = (held: ViewedRow | null) => {
  const ownIds = ownAccountIds(held);
  const idsKey = ownIds.join(',');
  const point = ledgerPointOf(held);

  const { data: faces } = useLiveData(
    () => accountFacesQuery(ownIds),
    ['accounts'],
    [idsKey],
    { enabled: held !== null },
  );
  const { data: balances } = useLiveData(
    () => balancesAfterQuery(ownIds, point),
    ['transactions', 'accounts'],
    [idsKey, point.occurredAt, point.createdAt, point.id],
    { enabled: held?.status === 'accepted' },
  );
  const { data: accounts } = useLiveData(
    () => accountListQuery(),
    ['transactions', 'accounts'],
    [],
    { enabled: held?.type === 'correction' },
  );

  return { faces, balances, accounts };
};

export const useViewedTransaction = (id: string) => {
  const { data: rows } = useLiveData(
    () => transactionQuery(id),
    ['transactions'],
    [id],
    { seed: heldRow(id) },
  );
  const row = rows?.[0] ?? null;
  const { faces, balances, accounts } = useViewedAccounts(row);

  const { data: lines } = useLiveData(
    () => itemsForQuery([id]),
    ['transaction_items', 'items'],
    [id],
  );
  const { data: tagRows } = useLiveData(
    () => tagNamesForQuery([id]),
    ['transaction_tags'],
    [id],
    { seed: heldTags(id) },
  );

  const groupId = row?.splitGroupId ?? null;

  const { data: siblings } = useLiveData(
    () => splitGroupQuery(groupId ?? ''),
    ['transactions'],
    [groupId],
    { enabled: groupId !== null },
  );

  useOpenedIn(
    'view-transaction',
    viewReady({ row, faces, tagRows, lines, groupId, siblings, balances }),
  );

  return {
    rows,
    row,
    faces,
    balances,
    accounts,
    lines,
    tagRows,
    groupId,
    siblings,
  };
};
