import { useTranslation } from 'react-i18next';

import { useFilterOptions } from '../hooks/useFilterOptions';
import { ScrollView, View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { ChipGroup } from '@/components/choice/ChipGroup';
import { AmountBoundField } from './AmountBoundField';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { transactionStatuses, transactionTypes } from '@/lib/db';
import {
  activeFilterCount,
  emptyFilter,
  toggle,
  type TransactionFilter,
} from '../domain/filter';
import { datePeriods } from '../domain/period';
import { CalendarField } from '@/components/fields/CalendarField';

const SPLIT = 'split' as const;

const dayStart = (iso: string): string => {
  const day = new Date(iso);
  day.setHours(0, 0, 0, 0);

  return day.toISOString();
};

const dayEnd = (iso: string): string => {
  const day = new Date(iso);
  day.setHours(23, 59, 59, 999);

  return day.toISOString();
};

const monthSoFar = (today: Date) => ({
  from: dayStart(
    new Date(today.getFullYear(), today.getMonth(), 1).toISOString(),
  ),
  to: dayEnd(today.toISOString()),
});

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
  const { t, i18n } = useTranslation();
  const { accounts, categoriesByKind, tags } = useFilterOptions();

  const count = activeFilterCount(filter);

  return (
    <Overlay visible={visible} onClose={onClose}>
      <OverlayTitle
        action={
          count > 0 ? (
            <Text variant="label" tone="primary">
              {count}
            </Text>
          ) : null
        }
      >
        {t('transactions.filters')}
      </OverlayTitle>

      <ScrollView
        style={{ flexShrink: 1 }}
        contentContainerStyle={{ paddingBottom: 12 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-6">
          <ChipGroup
            title={t('transactions.period')}
            options={datePeriods.map((period) => ({
              value: period,
              label: t(`transactions.periods.${period}`),
            }))}
            selected={[filter.period]}
            onToggle={(period) =>
              onChange({
                ...filter,
                period,
                custom:
                  period === 'custom' && filter.custom.from === null
                    ? monthSoFar(new Date())
                    : filter.custom,
              })
            }
          />

          {filter.period === 'custom' ? (
            <View className="flex-row gap-2">
              <View className="flex-1">
                <CalendarField
                  label={t('reports.from')}
                  value={filter.custom.from ?? new Date().toISOString()}
                  locale={i18n.language}
                  todayLabel={t('common.today')}
                  closeLabel={t('common.close')}
                  onChange={(from) =>
                    onChange({
                      ...filter,
                      custom: { ...filter.custom, from: dayStart(from) },
                    })
                  }
                />
              </View>

              <View className="flex-1">
                <CalendarField
                  label={t('reports.to')}
                  value={filter.custom.to ?? new Date().toISOString()}
                  locale={i18n.language}
                  todayLabel={t('common.today')}
                  closeLabel={t('common.close')}
                  onChange={(to) =>
                    onChange({
                      ...filter,
                      custom: { ...filter.custom, to: dayEnd(to) },
                    })
                  }
                />
              </View>
            </View>
          ) : null}

          <Stack gap="inline">
            <Text variant="label" tone="muted">
              {t('transactions.amountRange')}
            </Text>
            <View className="flex-row gap-2">
              <View className="flex-1">
                <AmountBoundField
                  placeholder={t('transactions.minAmount')}
                  value={filter.minAmount}
                  onChange={(minAmount) => onChange({ ...filter, minAmount })}
                />
              </View>
              <View className="flex-1">
                <AmountBoundField
                  placeholder={t('transactions.maxAmount')}
                  value={filter.maxAmount}
                  onChange={(maxAmount) => onChange({ ...filter, maxAmount })}
                />
              </View>
            </View>
          </Stack>

          <ChipGroup
            title={t('transactions.filterTypes')}
            options={[
              ...transactionTypes.map((type) => ({
                value: type,
                label: t(`transactions.type.${type}`),
              })),
              { value: SPLIT, label: t('transactions.splitKind') },
            ]}
            selected={[...filter.types, ...(filter.split ? [SPLIT] : [])]}
            onToggle={(type) =>
              type === SPLIT
                ? onChange({ ...filter, split: !filter.split })
                : onChange({ ...filter, types: toggle(filter.types, type) })
            }
          />

          <ChipGroup
            title={t('transactions.status')}
            options={transactionStatuses.map((status) => ({
              value: status,
              label: t(`transactions.statuses.${status}`),
            }))}
            selected={filter.statuses}
            onToggle={(status) =>
              onChange({ ...filter, statuses: toggle(filter.statuses, status) })
            }
          />

          {accounts.length > 0 ? (
            <ChipGroup
              title={t('transactions.filterAccounts')}
              badges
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
                badges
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

          {tags.length > 0 ? (
            <ChipGroup
              title={t('transactions.tags')}
              badges
              options={tags}
              selected={filter.tagIds}
              onToggle={(id) =>
                onChange({ ...filter, tagIds: toggle(filter.tagIds, id) })
              }
            />
          ) : null}

          {accounts.length > 0 ? (
            <ChipGroup
              title={t('transactions.filterTransfers')}
              badges
              options={accounts}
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
            style={{ opacity: count === 0 ? 0.4 : 1 }}
            onPress={() => {
              if (count === 0) return;

              onChange({ ...emptyFilter(), query: filter.query });
              onClose();
            }}
          />
        </View>
        <View className="flex-1">
          <Button label={t('transactions.apply')} onPress={onClose} />
        </View>
      </View>
    </Overlay>
  );
};
