import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { CustomChipGroup } from '@/components/customs/CustomChipGroup';
import { CustomField } from '@/components/customs/CustomField';
import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { CustomSegmented } from '@/components/customs/CustomSegmented';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { accountListQuery } from '@/features/accounts/queries';
import { categoryLabel } from '@/features/categories/system';
import { parentChoices } from '@/features/categories/tree';
import { categoryKinds, transactionTypes } from '@/lib/db';
import { categoryListQuery } from '@/features/categories/queries';
import {
  activeFilterCount,
  emptyFilter,
  sortDirections,
  sortFields,
  toggle,
  type TransactionFilter,
} from './filter';
import { datePeriods } from './period';
import { parseAmountInput } from '@/lib/money';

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

  const categoriesByKind = useMemo(
    () =>
      categoryKinds.map((kind) => ({
        kind,
        options: parentChoices(categoryRows ?? [], kind).map((choice) => ({
          value: choice.id,
          label: categoryLabel(choice.id, choice.name, t),
        })),
      })),
    [categoryRows, t],
  );

  const transfers = useMemo(
    () =>
      (accountRows ?? [])
        .filter((account) => !account.archived)
        .map((account) => ({ value: account.id, label: account.name })),
    [accountRows],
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
            title={t('transactions.period')}
            options={datePeriods
              .filter((period) => period !== 'custom')
              .map((period) => ({
                value: period,
                label: t(`transactions.periods.${period}`),
              }))}
            selected={[filter.period]}
            onToggle={(period) => onChange({ ...filter, period })}
          />

          <View className="gap-2">
            <Text variant="label" tone="muted">
              {t('transactions.amountRange')}
            </Text>
            <View className="flex-row gap-2">
              <View className="flex-1">
                <CustomField
                  label={t('transactions.minAmount')}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  value={
                    filter.minAmount === null ? '' : String(filter.minAmount)
                  }
                  onChangeText={(value) =>
                    onChange({ ...filter, minAmount: parseAmountInput(value) })
                  }
                />
              </View>
              <View className="flex-1">
                <CustomField
                  label={t('transactions.maxAmount')}
                  keyboardType="decimal-pad"
                  placeholder="∞"
                  value={
                    filter.maxAmount === null ? '' : String(filter.maxAmount)
                  }
                  onChangeText={(value) =>
                    onChange({ ...filter, maxAmount: parseAmountInput(value) })
                  }
                />
              </View>
            </View>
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

          {categoriesByKind.map((group) =>
            group.options.length > 0 ? (
              <CustomChipGroup
                key={group.kind}
                title={t(`transactions.filterCategories.${group.kind}`)}
                options={group.options}
                selected={filter.categoryIds}
                onToggle={(id) =>
                  onChange({
                    ...filter,
                    categoryIds: toggle(filter.categoryIds, id),
                  })
                }
              />
            ) : null,
          )}

          {transfers.length > 0 ? (
            <CustomChipGroup
              title={t('transactions.filterTransfers')}
              options={transfers}
              selected={filter.counterAccountIds}
              onToggle={(id) =>
                onChange({
                  ...filter,
                  counterAccountIds: toggle(filter.counterAccountIds, id),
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
