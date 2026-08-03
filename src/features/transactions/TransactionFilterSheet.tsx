import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { accountListQuery } from '@/features/accounts/queries';
import { categoryListQuery } from '@/features/categories/queries';
import { transactionTypes } from '@/lib/db';
import {
  emptyFilter,
  sortDirections,
  sortFields,
  toggle,
  type TransactionFilter,
} from './filter';
import { CustomChipGroup } from '@/components/customs/CustomChipGroup';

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

  return (
    <CustomOverlay visible={visible} onClose={onClose}>
      <Text variant="heading" className="mb-3">
        {t('transactions.filters')}
      </Text>

      <ScrollView>
        <View className="gap-4">
          <CustomChipGroup
            title={t('transactions.sort')}
            options={sortFields.map((field) => ({
              value: field,
              label: t(`transactions.sortBy.${field}`),
            }))}
            selected={[filter.sortField]}
            onToggle={(sortField) => onChange({ ...filter, sortField })}
          />

          <CustomChipGroup
            options={sortDirections.map((direction) => ({
              value: direction,
              label: t(`transactions.sortDirection.${direction}`),
            }))}
            selected={[filter.sortDirection]}
            onToggle={(sortDirection) => onChange({ ...filter, sortDirection })}
          />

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

      <View className="mt-4 flex-row gap-2">
        <View className="flex-1">
          <Button
            variant="outline"
            label={t('transactions.reset')}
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
