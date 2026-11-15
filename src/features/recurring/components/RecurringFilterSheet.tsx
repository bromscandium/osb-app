import { useTranslation } from 'react-i18next';

import { ChipGroup } from '@/components/choice/ChipGroup';
import {
  differs,
  FilterShell,
  useStaged,
} from '@/features/transactions/components/FilterShell';
import { AmountRange } from '@/features/transactions/components/AmountRange';
import { toggle } from '@/features/transactions/domain/filter';
import { typeTint } from '@/features/transactions/domain/type-chips';
import { useFilterOptions } from '@/features/transactions/hooks/useFilterOptions';
import { recurrenceFrequencies } from '@/lib/db';
import { useTheme } from '@/lib/theme';
import {
  emptyRecurringFilter,
  recurringFilterCount,
  type RecurringFilter,
  type RecurringKind,
} from '../domain/filter';

const KINDS: RecurringKind[] = ['expense', 'income'];

interface Props {
  visible: boolean;
  filter: RecurringFilter;
  onChange: (filter: RecurringFilter) => void;
  onClose: () => void;
}

export const RecurringFilterSheet = ({
  visible,
  filter: applied,
  onChange: apply,
  onClose,
}: Props) => {
  const [filter, onChange] = useStaged(applied, visible);
  const { t } = useTranslation();
  const theme = useTheme();
  const { accounts, categoriesByKind } = useFilterOptions();
  const count = recurringFilterCount(filter);

  return (
    <FilterShell
      visible={visible}
      count={count}
      changed={differs(filter, applied)}
      onApply={() => apply(filter)}
      onReset={() => apply(emptyRecurringFilter())}
      onClose={onClose}
    >
      <ChipGroup
        title={t('transactions.period')}
        expanded
        options={recurrenceFrequencies.map((frequency) => ({
          value: frequency,
          label: t(`recurring.frequencies.${frequency}`),
        }))}
        selected={filter.periods}
        onToggle={(period) =>
          onChange({ ...filter, periods: toggle(filter.periods, period) })
        }
      />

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
        options={KINDS.map((kind) => ({
          value: kind,
          label: t(`transactions.type.${kind}`),
          tint: typeTint(kind, theme),
        }))}
        selected={filter.types}
        onToggle={(kind) =>
          onChange({ ...filter, types: toggle(filter.types, kind) })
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

      {categoriesByKind
        .filter((group) => KINDS.some((kind) => kind === group.kind))
        .map((group) =>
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
    </FilterShell>
  );
};
