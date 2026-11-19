import { budgetName } from '@/features/budgets/domain/budget-name';
import { useLiveQuery } from '@/lib/db/live';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { BudgetFilterSheet } from '../components/BudgetFilterSheet';
import {
  budgetFilterCount,
  emptyBudgetFilter,
  matchesBudget,
} from '../domain/filter';
import { SearchBar } from '@/components/choice/SearchBar';
import { ScreenList } from '@/components/layout/ScreenList';
import { Screen } from '@/components/layout/Screen';
import { FolderBar } from '@/components/navigation/FolderBar';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';
import { EmptyState } from '@/components/states/EmptyState';
import {
  BudgetEditor,
  type BudgetDraft,
} from '@/features/budgets/components/BudgetEditor';
import { accountSide, periodKey } from '../domain/account-side';
import { BudgetRow } from '@/features/budgets/components/BudgetRow';
import {
  budgetListQuery,
  createBudget,
  deleteBudget,
  updateBudget,
} from '@/lib/db/repositories/budgets';
import { spendingRowsQuery } from '@/lib/db/repositories/transactions';
import { fromMicros, microsFromRaw } from '@/lib/money';
import { useFormattingStore } from '@/store/formatting';
import { useClosable } from '@/hooks/useClosable';
import { useBudgetAlerts } from '@/features/budgets/hooks/useBudgetAlerts';
import { rateBetween } from '@/features/rates/domain/api';
import { useRatesStore } from '@/store/rates';
import { todayIso } from '@/lib/time';
import { readBudgets } from '@/features/budgets/domain/state';

const emptyDraft = (currency: string): BudgetDraft => ({
  id: null,
  name: '',
  categoryId: null,
  accountId: null,
  amount: '',
  currency,
  period: 'monthly',
  startsOn: todayIso(),
  endsOn: null,
});

const BudgetsScreen = () => {
  const bottomSpace = useBottomSpace() ?? 0;
  const { t, i18n } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const editor = useClosable<BudgetDraft>();
  const draft = editor.shown;
  const [query, setQuery] = useState('');

  const table = useRatesStore((state) => state.table);
  const { data: budgets, ready: budgetsReady } =
    useLiveQuery(budgetListQuery());
  const { data: transactions, ready: spendingReady } =
    useLiveQuery(spendingRowsQuery());

  const rows = useMemo(() => {
    const list = budgets ?? [];
    const readings = new Map(
      readBudgets(list, transactions ?? [], {
        names: (budget) => budgetName(budget, t),
        baseCurrency,
        rateTo: (currency) => rateBetween(currency, baseCurrency, table),
        today: new Date(),
      }).map((reading) => [reading.id, reading]),
    );

    return list.map((budget) => {
      const reading = readings.get(budget.id);

      return {
        ...budget,
        given: budget.name,
        name: reading?.name ?? '',
        spent: reading?.spent ?? microsFromRaw(0),
        limit: reading?.limit ?? budget.amount,
        left: reading?.daysLeft ?? 0,
      };
    });
  }, [budgets, transactions, baseCurrency, table, t]);

  const [filter, setFilter] = useState(emptyBudgetFilter);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useBudgetAlerts(rows, budgetsReady && spendingReady);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return rows.filter(
      (row) =>
        `${row.name} ${row.categoryName ?? ''} ${row.accountName ?? ''}`
          .toLowerCase()
          .includes(needle) &&
        matchesBudget(
          { ...row, baseLimit: fromMicros(microsFromRaw(row.limit)) },
          filter,
        ),
    );
  }, [rows, query, filter]);

  useFolderChrome(null);

  return (
    <Screen padded={false} edges={{ top: false, bottom: false }}>
      <FolderBar>
        <SearchBar
          inline
          value={query}
          placeholder={t('common.search')}
          clearLabel={t('common.close')}
          createLabel={t('budgets.new')}
          filterCount={budgetFilterCount(filter)}
          filterLabel={t('transactions.filters')}
          onOpenFilters={() => setFiltersOpen(true)}
          onChange={setQuery}
          onCreate={() => editor.open(emptyDraft(baseCurrency))}
        />
      </FolderBar>

      {shown.length === 0 ? (
        <EmptyState
          icon="Target"
          title={t('budgets.empty')}
          hint={t('budgets.emptyHint')}
        />
      ) : (
        <ScreenList
          data={shown}
          contentContainerStyle={{ paddingBottom: bottomSpace }}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <BudgetRow
              name={item.name}
              icon={item.categoryIcon ?? null}
              color={item.categoryColor ?? null}
              amount={microsFromRaw(item.limit)}
              spent={item.spent}
              currency={baseCurrency}
              locale={i18n.language}
              daysLeft={item.left}
              period={t(periodKey(item.period, item.endsOn))}
              account={accountSide(item, t('budgets.allAccounts'))}
              onPress={() =>
                editor.open({
                  id: item.id,
                  name: item.given ?? '',
                  categoryId: item.categoryId,
                  accountId: item.accountId,
                  amount: String(fromMicros(microsFromRaw(item.amount))),
                  currency: item.currency,
                  period: item.period,
                  startsOn: item.startsOn,
                  endsOn: item.endsOn,
                })
              }
            />
          )}
        />
      )}

      <BudgetFilterSheet
        visible={filtersOpen}
        filter={filter}
        onChange={setFilter}
        onClose={() => setFiltersOpen(false)}
      />

      {draft ? (
        <BudgetEditor
          visible={editor.visible}
          draft={draft}
          onClose={() => editor.close()}
          onSubmit={async (values) => {
            if (draft.id) await updateBudget(draft.id, values);
            else await createBudget(values);
          }}
          onDelete={
            draft.id
              ? async () => {
                  if (draft.id) await deleteBudget(draft.id);
                }
              : undefined
          }
        />
      ) : null}
    </Screen>
  );
};

export default BudgetsScreen;
