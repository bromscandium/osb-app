import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { categoryLabel } from '@/features/categories/domain/system';
import { categoryOptions as toCategoryOptions } from '@/features/categories/domain/tree';
import { categoryKinds } from '@/lib/db';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';

export const useFilterOptions = () => {
  const { t } = useTranslation();

  const { data: accountRows } = useLiveQuery(accountListQuery());
  const { data: categoryRows } = useLiveQuery(categoryListQuery());

  const accounts = useMemo(
    () =>
      (accountRows ?? [])
        .filter((account) => !account.archived)
        .map((account) => ({
          value: account.id,
          label: account.name,
          icon: account.icon ?? account.typeIcon,
          color: account.color,
        })),
    [accountRows],
  );

  const categoriesByKind = useMemo(
    () =>
      categoryKinds.map((kind) => ({
        kind,
        options: toCategoryOptions(categoryRows ?? [], kind, (id, name) =>
          categoryLabel(id, name, t),
        ),
      })),
    [categoryRows, t],
  );

  return { accounts, categoriesByKind };
};
