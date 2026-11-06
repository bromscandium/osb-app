import { useTranslation } from 'react-i18next';

import { useFilterOptions } from '../hooks/useFilterOptions';
import { View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { ChipGroup } from '@/components/choice/ChipGroup';
import { AmountBoundField } from './AmountBoundField';
import { Overlay } from '@/components/overlays/Overlay';
import { SheetScrollView } from '@/components/overlays/SheetScroll';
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
import { useTheme } from '@/lib/theme';
import { typeTint } from '../domain/type-chips';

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

const TransferChips = ({
  accounts,
  filter,
  onChange,
}: {
  accounts: ReturnType<typeof useFilterOptions>['accounts'];
  filter: TransactionFilter;
  onChange: (filter: TransactionFilter) => void;
}) => {
  const { t } = useTranslation();

  if (accounts.length === 0) return null;

  return (
    <>
      <ChipGroup
        title={t('transactions.filterTransfersFrom')}
        badges
        options={accounts}
        selected={filter.sourceAccountIds}
        onToggle={(id) =>
          onChange({
            ...filter,
            sourceAccountIds: toggle(filter.sourceAccountIds, id),
          })
        }
      />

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
    </>
  );
};

export const TransactionFilterSheet = ({
  visible,
  filter,
  onChange,
  onClose,
}: Props) => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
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

      <SheetScrollView
        style={{ flexShrink: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-6">
          <ChipGroup
            title={t('transactions.period')}
            expanded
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
                  quiet
                  short
                  label={t('reports.from')}
                  value={filter.custom.from ?? new Date().toISOString()}
                  locale={i18n.language}
                  todayLabel={t('common.today')}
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
                  quiet
                  short
                  label={t('reports.to')}
                  value={filter.custom.to ?? new Date().toISOString()}
                  locale={i18n.language}
                  todayLabel={t('common.today')}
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
            expanded
            options={[
              ...transactionTypes.map((type) => ({
                value: type,
                label: t(`transactions.type.${type}`),
                tint: typeTint(type, theme),
              })),
              {
                value: SPLIT,
                label: t('transactions.splitKind'),
                tint: theme.primary,
              },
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

          <TransferChips
            accounts={accounts}
            filter={filter}
            onChange={onChange}
          />
        </View>
      </SheetScrollView>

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
