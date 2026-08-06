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
import type { CategoryKind } from '@/lib/db';

export interface TagOption {
  id: string;
  name: string;
  color: string | null;
}

export interface LedgerOptionSettings {
  kind?: CategoryKind;
  anyAccountValue?: string;
  anyAccountLabel?: string;
}

export const useLedgerOptions = (settings: LedgerOptionSettings = {}) => {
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

  const { kind = 'expense', anyAccountValue, anyAccountLabel } = settings;

  const accountOptions = useMemo(
    () =>
      toAccountOptions(accountRows ?? [], {
        anyValue: anyAccountValue,
        anyLabel: anyAccountLabel,
      }),
    [accountRows, anyAccountValue, anyAccountLabel],
  );

  const categoryOptions = useMemo(
    () =>
      toCategoryOptions(categoryRows ?? [], kind, (id, name) =>
        categoryLabel(id, name, t),
      ),
    [categoryRows, kind, t],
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
