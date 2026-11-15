import { useMemo } from 'react';

import { flowOf, type Flow } from '@/features/accounts/domain/cash-flow';
import { useLiveData } from '@/hooks/useLiveData';
import { accountTypeListQuery } from '@/lib/db/repositories/accounts';
import { flowBetweenQuery } from '@/lib/db/repositories/transactions';

export const useWalletFlow = (
  from: string,
  to: string,
  awake: boolean,
  baseCurrency: string,
): Flow | null => {
  const { data: types } = useLiveData(
    () => accountTypeListQuery(),
    ['account_types'],
    [],
    { enabled: awake },
  );
  const { data: rows } = useLiveData(
    () => flowBetweenQuery(from, to),
    ['transactions', 'accounts'],
    [from, to],
    { enabled: awake },
  );

  return useMemo(() => {
    if (!types || !rows) return null;

    const spendable = new Set(
      types.filter((type) => type.spendable).map((type) => type.id),
    );

    return flowOf(rows, spendable, baseCurrency);
  }, [types, rows, baseCurrency]);
};
