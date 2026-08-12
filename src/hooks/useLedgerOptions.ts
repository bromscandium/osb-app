import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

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
  const { i18n } = useTranslation();
  const { data } = useLiveQuery(db.select().from(currencies));

  return useMemo(
    () => toCurrencyOptions(data ?? [], i18n.language),
    [data, i18n.language],
  );
};

export const useAccountOptions = (settings: AccountOptionSettings = {}) => {
  const { data } = useLiveQuery(accountListQuery);
  const { anyValue, anyLabel, includeArchived } = settings;

  return useMemo(
    () => toAccountOptions(data ?? [], { anyValue, anyLabel, includeArchived }),
    [data, anyValue, anyLabel, includeArchived],
  );
};

export const useAccountSections = (settings: AccountOptionSettings = {}) => {
  const { t } = useTranslation();
  const { data } = useLiveQuery(accountListQuery);
  const { includeArchived } = settings;

  return useMemo(
    () =>
      toAccountSections(data ?? [], t('accounts.unaccounted'), {
        includeArchived,
      }),
    [data, t, includeArchived],
  );
};

export const useCategorySections = (kind: CategoryKind) => {
  const { t } = useTranslation();
  const { data } = useLiveQuery(categoryListQuery);

  return useMemo(
    () =>
      toCategorySections(data ?? [], kind, (id, name) =>
        categoryLabel(id, name, t),
      ),
    [data, kind, t],
  );
};

export const useCategoryOptions = (
  kind: CategoryKind,
  settings: CategoryOptionSettings = {},
) => {
  const { t } = useTranslation();
  const { data } = useLiveQuery(categoryListQuery);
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
  const { data } = useLiveQuery(tagListQuery);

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
  const { data } = useLiveQuery(payeeListQuery);

  return data ?? [];
};

export interface LedgerOptionSettings extends AccountOptionSettings {
  kind?: CategoryKind;
}

export const useLedgerOptions = ({
  kind = 'expense',
  ...account
}: LedgerOptionSettings = {}) => ({
  accountOptions: useAccountOptions(account),
  accountSections: useAccountSections(account),
  categoryOptions: useCategoryOptions(kind),
  categorySections: useCategorySections(kind),
  currencyOptions: useCurrencyOptions(),
  tagOptions: useTagOptions(),
  payees: usePayees(),
});
