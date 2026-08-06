import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { accountOptions as toAccountOptions } from '@/features/accounts/domain/options';
import { categoryLabel } from '@/features/categories/domain/system';
import { categoryOptions as toCategoryOptions } from '@/features/categories/domain/tree';
import { currencyOptions as toCurrencyOptions } from '@/features/rates/domain/currency-options';
import { currencies, db } from '@/lib/db';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { payeeListQuery } from '@/lib/db/repositories/payees';
import { tagListQuery } from '@/lib/db/repositories/tags';
import type { TransactionType } from '@/lib/db/schema/transactions';

export interface TagOption {
  id: string;
  name: string;
  color: string | null;
}

export const useTransactionOptions = (type: TransactionType) => {
  const { t, i18n } = useTranslation();

  const { data: accountRows } = useLiveQuery(accountListQuery);
  const { data: categoryRows } = useLiveQuery(categoryListQuery);
  const { data: currencyRows } = useLiveQuery(db.select().from(currencies));
  const { data: tagRows } = useLiveQuery(tagListQuery);
  const { data: payeeRows } = useLiveQuery(payeeListQuery);

  const tagOptions = useMemo<TagOption[]>(
    () =>
      (tagRows ?? []).map((tag) => ({
        id: tag.id,
        name: tag.name,
        color: tag.color,
      })),
    [tagRows],
  );

  const accountOptions = useMemo(
    () => toAccountOptions(accountRows ?? []),
    [accountRows],
  );

  const categoryOptions = useMemo(
    () =>
      toCategoryOptions(
        categoryRows ?? [],
        type === 'income' ? 'income' : 'expense',
        (id, name) => categoryLabel(id, name, t),
      ),
    [categoryRows, type, t],
  );

  const currencyOptions = useMemo(
    () => toCurrencyOptions(currencyRows ?? [], i18n.language),
    [currencyRows, i18n.language],
  );

  return {
    accountOptions,
    categoryOptions,
    currencyOptions,
    tagOptions,
    payees: payeeRows ?? [],
  };
};
