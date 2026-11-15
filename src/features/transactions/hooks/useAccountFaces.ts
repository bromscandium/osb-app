import { useMemo } from 'react';

import { useLiveData } from '@/hooks/useLiveData';
import { accountListQuery } from '@/lib/db/repositories/accounts';

export interface AccountFace {
  name: string;
  icon: string | null;
  color: string | null;
}

export const useAccountFaces = () => {
  const { data: accountRows } = useLiveData(
    () => accountListQuery(),
    ['accounts'],
  );

  const accountNames = useMemo(
    () => new Map((accountRows ?? []).map((row) => [row.id, row.name])),
    [accountRows],
  );

  const accountsById = useMemo(
    () =>
      new Map<string, AccountFace>(
        (accountRows ?? []).map((row) => [
          row.id,
          { name: row.name, icon: row.icon, color: row.color },
        ]),
      ),
    [accountRows],
  );

  return { accountNames, accountsById };
};
