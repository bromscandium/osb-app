import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SearchBar } from '@/components/choice/SearchBar';
import { ScreenList } from '@/components/layout/ScreenList';
import { Screen } from '@/components/layout/Screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/EmptyState';
import {
  BudgetEditor,
  type BudgetDraft,
} from '@/features/budgets/components/BudgetEditor';
import { BudgetRow } from '@/features/budgets/components/BudgetRow';
import {
  availableLimit,
  budgetWindow,
  previousWindow,
  daysLeft,
  windowContains,
} from '@/features/budgets/domain/window';
import {
  budgetListQuery,
  createBudget,
  deleteBudget,
  updateBudget,
} from '@/lib/db/repositories/budgets';
import { categoryLabel } from '@/features/categories/domain/system';
import { tabTitleKey } from '@/config/tab-config';
import { transactionSummaryQuery } from '@/lib/db/repositories/transactions';
import { fromMicros, microsFromRaw } from '@/lib/money';
import { useFormattingStore } from '@/store/formatting';
import { useClosable } from '@/hooks/useClosable';
import { useBudgetAlerts } from '@/features/budgets/hooks/useBudgetAlerts';
import { baseAmount } from '@/lib/money/base-amount';
import { rateBetween } from '@/features/rates/domain/api';
import { useRatesStore } from '@/store/rates';

const emptyDraft = (currency: string): BudgetDraft => ({
  id: null,
  categoryId: null,
  accountId: null,
  amount: '',
  currency,
  period: 'monthly',
});

const BudgetsScreen = () => {
  const { t, i18n } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const editor = useClosable<BudgetDraft>();
  const draft = editor.shown;
  const [query, setQuery] = useState('');

  const table = useRatesStore((state) => state.table);
  const { data: budgets } = useLiveQuery(budgetListQuery);
  const { data: transactions } = useLiveQuery(transactionSummaryQuery);

  const rows = useMemo(() => {
    const today = new Date();

    return (budgets ?? []).map((budget) => {
      const window = budgetWindow(budget.period, today);
      const before = previousWindow(budget.period, today);

      const mine = (transactions ?? [])
        .filter((row) => row.categoryId === budget.categoryId)
        .filter((row) =>
          budget.accountId ? row.accountId === budget.accountId : true,
        )
        .filter((row) => row.type === 'expense');

      const within = (frame: typeof window) =>
        mine
          .filter((row) => windowContains(frame, row.occurredAt))
          .reduce(
            (total, row) => total + Number(baseAmount(row, baseCurrency)),
            0,
          );

      const limitInBase =
        budget.amount * rateBetween(budget.currency, baseCurrency, table);

      const spent = within(window);

      return {
        ...budget,
        spent: microsFromRaw(spent),
        amount: availableLimit({
          limit: limitInBase,
          spentBefore: within(before),
          rollover: Boolean(budget.rollover),
        }),
        left: daysLeft(window, today),
      };
    });
  }, [budgets, transactions, baseCurrency, table]);

  useBudgetAlerts(
    useMemo(
      () =>
        rows.map((row) => ({
          id: row.id,
          name: categoryLabel(row.categoryId, row.categoryName ?? '', t),
          limit: Number(row.amount),
          spent: row.spent,
        })),
      [rows, t],
    ),
  );

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;

    return rows.filter((row) =>
      `${row.categoryName ?? ''} ${row.accountName ?? ''}`
        .toLowerCase()
        .includes(needle),
    );
  }, [rows, query]);

  return (
    <Screen
      padded={false}
      edges={{ bottom: false }}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t(tabTitleKey('budgets'))}
    >
      {shown.length === 0 ? (
        <EmptyState
          icon="Target"
          title={t('budgets.empty')}
          hint={t('budgets.emptyHint')}
        />
      ) : (
        <ScreenList
          data={shown}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <BudgetRow
              name={categoryLabel(item.categoryId, item.categoryName ?? '', t)}
              icon={item.categoryIcon}
              color={item.categoryColor}
              amount={microsFromRaw(item.amount)}
              spent={item.spent}
              currency={baseCurrency}
              locale={i18n.language}
              daysLeft={item.left}
              accountName={item.accountName}
              onPress={() =>
                editor.open({
                  id: item.id,
                  categoryId: item.categoryId,
                  accountId: item.accountId,
                  amount: String(fromMicros(microsFromRaw(item.amount))),
                  currency: item.currency,
                  period: item.period,
                })
              }
            />
          )}
        />
      )}

      <SearchBar
        value={query}
        placeholder={t('common.search')}
        clearLabel={t('common.close')}
        createLabel={t('budgets.new')}
        onChange={setQuery}
        onCreate={() => editor.open(emptyDraft(baseCurrency))}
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
