import { useLiveQuery } from '@/lib/db/live';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useRatesStore } from '@/store/rates';

import {
  accountOptions as toAccountOptions,
  accountSections as toAccountSections,
  type AccountOptionSettings,
} from '@/features/accounts/domain/options';
import { categoryLabel } from '@/features/categories/domain/system';
import {
  categoryOptions as toCategoryOptions,
  categoryPickerSections as toCategorySections,
  type CategoryOptionSettings,
} from '@/features/categories/domain/tree';
import { currencyOptions as toCurrencyOptions } from '@/features/rates/domain/currency-options';
import { FIAT_CURRENCIES } from '@/features/rates/domain/fiat';
import { currencies, db, type CategoryKind } from '@/lib/db';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { payeeListQuery } from '@/lib/db/repositories/payees';
import { tagListQuery } from '@/lib/db/repositories/tags';

export interface TagOption {
  id: string;
  name: string;
  color: string | null;
}

export const useCurrencyOptions = () => {
  const { data } = useLiveQuery(db.select().from(currencies));
  const table = useRatesStore((state) => state.table);

  return useMemo(() => {
    const known = new Map(
      (data ?? []).map((row) => [row.code, row.name] as [string, string]),
    );

    for (const [code, name] of FIAT_CURRENCIES) {
      if (!known.has(code)) known.set(code, name);
    }

    return toCurrencyOptions(
      [...known].map(([code, name]) => ({ code, name })),
      (code) => table?.rates[code],
    );
  }, [data, table]);
};

export const useCategoryOptions = (
  kind: CategoryKind,
  settings: CategoryOptionSettings = {},
) => {
  const { t } = useTranslation();
  const { data } = useLiveQuery(categoryListQuery());
  const { excludeId, noneValue, noneLabel, hintFor } = settings;

  return useMemo(
    () =>
      toCategoryOptions(
        data ?? [],
        kind,
        (id, name) => categoryLabel(id, name, t),
        { excludeId, noneValue, noneLabel, hintFor },
      ),
    [data, kind, t, excludeId, noneValue, noneLabel, hintFor],
  );
};

export const useTagOptions = (): TagOption[] => {
  const { data } = useLiveQuery(tagListQuery());

  return useMemo(
    () =>
      (data ?? []).map((tag) => ({
        id: tag.id,
        name: tag.name,
        color: tag.color,
      })),
    [data],
  );
};

export const usePayees = () => {
  const { data } = useLiveQuery(payeeListQuery());

  return data ?? [];
};

export interface LedgerOptionSettings extends AccountOptionSettings {
  kind?: CategoryKind;
}

export const useLedgerOptions = ({
  kind = 'expense',
  ...account
}: LedgerOptionSettings = {}) => {
  const { t } = useTranslation();
  const { anyValue, anyLabel, includeArchived } = account;

  const { data: accountRows } = useLiveQuery(accountListQuery());
  const { data: categoryRows } = useLiveQuery(categoryListQuery());

  const accountOptions = useMemo(
    () =>
      toAccountOptions(accountRows ?? [], {
        anyValue,
        anyLabel,
        includeArchived,
      }),
    [accountRows, anyValue, anyLabel, includeArchived],
  );

  const accountSections = useMemo(
    () =>
      toAccountSections(accountRows ?? [], t('accounts.unaccounted'), {
        includeArchived,
      }),
    [accountRows, t, includeArchived],
  );

  const categoryOptions = useMemo(
    () =>
      toCategoryOptions(categoryRows ?? [], kind, (id, name) =>
        categoryLabel(id, name, t),
      ),
    [categoryRows, kind, t],
  );

  const categorySections = useMemo(
    () =>
      toCategorySections(categoryRows ?? [], kind, (id, name) =>
        categoryLabel(id, name, t),
      ),
    [categoryRows, kind, t],
  );

  return {
    accountOptions,
    accountSections,
    categoryOptions,
    categorySections,
    currencyOptions: useCurrencyOptions(),
    tagOptions: useTagOptions(),
    payees: usePayees(),
  };
};
