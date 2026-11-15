import { useTranslation } from 'react-i18next';

import { ChipGroup } from '@/components/choice/ChipGroup';
import { AmountRange } from '@/features/transactions/components/AmountRange';
import {
  differs,
  FilterShell,
  useStaged,
} from '@/features/transactions/components/FilterShell';
import { toggle } from '@/features/transactions/domain/filter';
import { useFilterOptions } from '@/features/transactions/hooks/useFilterOptions';
import { budgetPeriods } from '@/lib/db';
import {
  budgetFilterCount,
  emptyBudgetFilter,
  type BudgetFilter,
  type BudgetSpanChoice,
} from '../domain/filter';
import { periodKey } from '../domain/account-side';

const SPANS: BudgetSpanChoice[] = [...budgetPeriods, 'custom'];

interface Props {
  visible: boolean;
  filter: BudgetFilter;
  onChange: (filter: BudgetFilter) => void;
  onClose: () => void;
}

export const BudgetFilterSheet = ({
  visible,
  filter: applied,
  onChange: apply,
  onClose,
}: Props) => {
  const [filter, onChange] = useStaged(applied, visible);
  const { t } = useTranslation();
  const { accounts, categoriesByKind } = useFilterOptions();
  const categories =
    categoriesByKind.find((group) => group.kind === 'expense')?.options ?? [];

  return (
    <FilterShell
      visible={visible}
      count={budgetFilterCount(filter)}
      changed={differs(filter, applied)}
      onApply={() => apply(filter)}
      onReset={() => apply(emptyBudgetFilter())}
      onClose={onClose}
    >
      <ChipGroup
        title={t('transactions.period')}
        expanded
        options={SPANS.map((span) => ({
          value: span,
          label:
            span === 'custom'
              ? t('budgets.runsBetween')
              : t(periodKey(span, null)),
        }))}
        selected={filter.periods}
        onToggle={(span) =>
          onChange({ ...filter, periods: toggle(filter.periods, span) })
        }
      />

      {categories.length > 0 ? (
        <ChipGroup
          title={t('budgets.category')}
          badges
          options={categories}
          selected={filter.categoryIds}
          onToggle={(id) =>
            onChange({ ...filter, categoryIds: toggle(filter.categoryIds, id) })
          }
        />
      ) : null}

      {accounts.length > 0 ? (
        <ChipGroup
          title={t('transactions.filterAccounts')}
          badges
          options={accounts}
          selected={filter.accountIds}
          onToggle={(id) =>
            onChange({ ...filter, accountIds: toggle(filter.accountIds, id) })
          }
        />
      ) : null}

      <AmountRange
        min={filter.minAmount}
        max={filter.maxAmount}
        onChange={({ min, max }) =>
          onChange({ ...filter, minAmount: min, maxAmount: max })
        }
      />
    </FilterShell>
  );
};
