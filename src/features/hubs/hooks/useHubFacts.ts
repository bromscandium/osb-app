import { useLiveData } from '@/hooks/useLiveData';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { connectionListQuery } from '@/lib/db/repositories/connections';
import { payeeListQuery } from '@/lib/db/repositories/payees';
import { tagListQuery } from '@/lib/db/repositories/tags';

export type HubFacts = Record<string, string | null>;

const counted = (rows: readonly unknown[] | undefined): string | null =>
  rows === undefined ? null : String(rows.length);

export const useHubFacts = (): HubFacts => {
  const { data: accounts } = useLiveData(
    () => accountListQuery(),
    ['accounts', 'account_types', 'transactions'],
  );
  const { data: categories } = useLiveData(
    () => categoryListQuery(),
    ['categories'],
  );
  const { data: tags } = useLiveData(() => tagListQuery(), ['tags']);
  const { data: payees } = useLiveData(() => payeeListQuery(), ['payees']);
  const { data: connections } = useLiveData(
    () => connectionListQuery(),
    ['connections'],
  );

  return {
    '/accounts': counted(accounts?.filter((row) => !row.archived)),
    '/categories': counted(categories),
    '/tags': counted(tags),
    '/payees': counted(payees),
    '/banks': connections
      ? connections.map((row) => row.label).join(', ')
      : null,
    '/storage': null,
  };
};
