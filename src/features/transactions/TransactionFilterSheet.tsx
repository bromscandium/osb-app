import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { CustomChipGroup } from '@/components/customs/CustomChipGroup';
import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { CustomSegmented } from '@/components/customs/CustomSegmented';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { accountListQuery } from '@/features/accounts/queries';
import { categoryListQuery } from '@/features/categories/queries';
import { transactionTypes } from '@/lib/db';
import {
  activeFilterCount,
  emptyFilter,
  sortDirections,
  sortFields,
  toggle,
  type TransactionFilter,
} from './filter';

interface Props {
  visible: boolean;
  filter: TransactionFilter;
  onChange: (filter: TransactionFilter) => void;
  onClose: () => void;
}

export const TransactionFilterSheet = ({
  visible,
  filter,
  onChange,
  onClose,
}: Props) => {
  const { t } = useTranslation();
  const { data: accountRows } = useLiveQuery(accountListQuery);
  const { data: categoryRows } = useLiveQuery(categoryListQuery);

  const accounts = useMemo(
    () =>
      (accountRows ?? [])
        .filter((account) => !account.archived)
        .map((account) => ({ value: account.id, label: account.name })),
    [accountRows],
  );

  const categories = useMemo(
    () =>
      (categoryRows ?? [])
        .filter((category) => !category.archived && category.parentId !== null)
        .map((category) => ({ value: category.id, label: category.name })),
    [categoryRows],
  );

  const count = activeFilterCount(filter);

  return (
    <CustomOverlay visible={visible} onClose={onClose}>
      <View className="mb-4 flex-row items-center">
        <Text variant="heading" className="flex-1">
          {t('transactions.filters')}
        </Text>
        {count > 0 ? (
          <Text variant="label" tone="primary">
            {count}
          </Text>
        ) : null}
      </View>

      <ScrollView
        style={{ flexShrink: 1 }}
        contentContainerStyle={{ paddingBottom: 12 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-6">
          <View className="gap-2">
            <Text variant="label" tone="muted">
              {t('transactions.sort')}
            </Text>
            <CustomSegmented
              value={filter.sortField}
              onChange={(sortField) => onChange({ ...filter, sortField })}
              options={sortFields.map((field) => ({
                value: field,
                label: t(`transactions.sortBy.${field}`),
              }))}
            />
            <CustomSegmented
              value={filter.sortDirection}
              onChange={(sortDirection) =>
                onChange({ ...filter, sortDirection })
              }
              options={sortDirections.map((direction) => ({
                value: direction,
                label: t(`transactions.sortDirection.${direction}`),
              }))}
            />
          </View>

          <CustomChipGroup
            title={t('transactions.filterTypes')}
            options={transactionTypes.map((type) => ({
              value: type,
              label: t(`transactions.type.${type}`),
            }))}
            selected={filter.types}
            onToggle={(type) =>
              onChange({ ...filter, types: toggle(filter.types, type) })
            }
          />

          {accounts.length > 0 ? (
            <CustomChipGroup
              title={t('transactions.filterAccounts')}
              options={accounts}
              selected={filter.accountIds}
              onToggle={(id) =>
                onChange({
                  ...filter,
                  accountIds: toggle(filter.accountIds, id),
                })
              }
            />
          ) : null}

          {categories.length > 0 ? (
            <CustomChipGroup
              title={t('transactions.filterCategories')}
              options={categories}
              selected={filter.categoryIds}
              onToggle={(id) =>
                onChange({
                  ...filter,
                  categoryIds: toggle(filter.categoryIds, id),
                })
              }
            />
          ) : null}
        </View>
      </ScrollView>

      <View className="mt-5 flex-row gap-2">
        <View className="flex-1">
          <Button
            variant="outline"
            label={t('transactions.reset')}
            disabled={count === 0}
            onPress={() => onChange({ ...emptyFilter(), query: filter.query })}
          />
        </View>
        <View className="flex-1">
          <Button label={t('transactions.apply')} onPress={onClose} />
        </View>
      </View>
    </CustomOverlay>
  );
};
