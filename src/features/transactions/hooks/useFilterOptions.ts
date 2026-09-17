import { useLiveQuery } from '@/lib/db/live';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { categoryLabel } from '@/features/categories/domain/system';
import { categoryOptions as toCategoryOptions } from '@/features/categories/domain/tree';
import { categoryKinds } from '@/lib/db';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { tagListQuery } from '@/lib/db/repositories/tags';

export const useFilterOptions = () => {
  const { t } = useTranslation();

  const { data: accountRows } = useLiveQuery(accountListQuery());
  const { data: categoryRows } = useLiveQuery(categoryListQuery());
  const { data: tagRows } = useLiveQuery(tagListQuery());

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

  const tags = useMemo(
    () =>
      (tagRows ?? [])
        .filter((tag) => !tag.archived)
        .map((tag) => ({
          value: tag.id,
          label: tag.name,
          icon: tag.icon ?? undefined,
          color: tag.color,
        })),
    [tagRows],
  );

  return { accounts, categoriesByKind, tags };
};
