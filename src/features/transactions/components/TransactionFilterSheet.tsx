import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { ChipGroup } from '@/components/choice/ChipGroup';
import { Field } from '@/components/fields/Field';
import { Overlay } from '@/components/overlays/Overlay';
import { Segmented } from '@/components/choice/Segmented';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryLabel } from '@/features/categories/domain/system';
import { categoryOptions as toCategoryOptions } from '@/features/categories/domain/tree';
import { categoryKinds, transactionTypes } from '@/lib/db';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import {
  activeFilterCount,
  emptyFilter,
  sortDirections,
  sortFields,
  toggle,
  type TransactionFilter,
} from '../domain/filter';
import { datePeriods } from '../domain/period';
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
        options: toCategoryOptions(categoryRows ?? [], kind, (id, name) =>
          categoryLabel(id, name, t),
        ),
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
    <Overlay visible={visible} onClose={onClose}>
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
          <Stack gap="inline">
            <Text variant="label" tone="muted">
              {t('transactions.sort')}
            </Text>
            <Segmented
              value={filter.sortField}
              onChange={(sortField) => onChange({ ...filter, sortField })}
              options={sortFields.map((field) => ({
                value: field,
                label: t(`transactions.sortBy.${field}`),
              }))}
            />
            <Segmented
              value={filter.sortDirection}
              onChange={(sortDirection) =>
                onChange({ ...filter, sortDirection })
              }
              options={sortDirections.map((direction) => ({
                value: direction,
                label: t(`transactions.sortDirection.${direction}`),
              }))}
            />
          </Stack>

          <ChipGroup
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

          <Stack gap="inline">
            <Text variant="label" tone="muted">
              {t('transactions.amountRange')}
            </Text>
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Field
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
                <Field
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
          </Stack>

          <ChipGroup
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
            <ChipGroup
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
              <ChipGroup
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
            <ChipGroup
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
    </Overlay>
  );
};
