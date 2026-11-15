import { useTranslation } from 'react-i18next';

import { useFilterOptions } from '../hooks/useFilterOptions';
import { View } from 'react-native';

import { ChipGroup } from '@/components/choice/ChipGroup';
import {
  differs,
  FilterShell,
  useStaged,
} from '@/features/transactions/components/FilterShell';
import { AmountRange } from './AmountRange';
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
  filter: applied,
  onChange: apply,
  onClose,
}: Props) => {
  const [filter, onChange] = useStaged(applied, visible);
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { accounts, categoriesByKind, tags } = useFilterOptions();

  const count = activeFilterCount(filter);

  return (
    <FilterShell
      visible={visible}
      count={count}
      changed={differs(filter, applied)}
      onApply={() => apply(filter)}
      onReset={() => apply({ ...emptyFilter(), query: filter.query })}
      onClose={onClose}
    >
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

      <AmountRange
        min={filter.minAmount}
        max={filter.maxAmount}
        onChange={({ min, max }) =>
          onChange({ ...filter, minAmount: min, maxAmount: max })
        }
      />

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

      <TransferChips accounts={accounts} filter={filter} onChange={onChange} />
    </FilterShell>
  );
};
