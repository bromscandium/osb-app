import { useMemo } from 'react';
import { useOnceSeen } from '@/hooks/useOnceSeen';
import { useTranslation } from 'react-i18next';

import type { CategoryRow } from '@/features/calendar/domain/by-category';
import { summariseByCategory } from '@/features/calendar/domain/by-category';
import {
  cashFlow,
  netWorthOverTime,
  type Grain,
} from '@/features/reports/domain/cash-flow';
import {
  boughtItems,
  taggedTotals,
  wholeLines,
} from '@/features/reports/domain/bought-items';
import {
  budgetLines,
  type BudgetSetting,
} from '@/features/reports/domain/budget-report';
import { budgetListQuery } from '@/lib/db/repositories/budgets';
import { tagLinkQuery } from '@/lib/db/repositories/tag-links';
import { itemLinkQuery } from '@/lib/db/repositories/item-links';
import { feeReport } from '@/features/reports/domain/fees';
import { highlightsOf } from '@/features/reports/domain/highlights';
import type { DayRange } from '@/features/reports/domain/report-period';
import { useLiveData } from '@/hooks/useLiveData';
import { useRangeRows } from '@/features/reports/hooks/useRangeRows';
import { useWalletFlow } from '@/features/reports/hooks/useWalletFlow';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { rateBetween } from '@/features/rates/domain/api';
import { useRatesStore } from '@/store/rates';
import { carriedBeforeQuery } from '@/lib/db/repositories/transactions';
import { useFormattingStore } from '@/store/formatting';

const LEDGER = [
  'transactions',
  'accounts',
  'categories',
  'items',
  'transaction_items',
];

const shifted = (from: string, to: string): { from: string; to: string } => {
  const start = Date.parse(from);
  const end = Date.parse(to);
  const span = Number.isFinite(start) && Number.isFinite(end) ? end - start : 0;

  return {
    from: new Date(start - span).toISOString(),
    to: from,
  };
};

const touches = (row: CategoryRow, accountId: string | null): boolean =>
  accountId === null ||
  row.accountId === accountId ||
  row.counterAccountId === accountId;

export const useReportData = (
  range: DayRange,
  grain: Grain,
  accountId: string | null = null,
) => {
  const { t } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const awake = useOnceSeen();

  const { from, to } = range;
  const previous = useMemo(() => shifted(from, to), [from, to]);

  const data = useRangeRows(from, to, awake);
  const moved = useWalletFlow(from, to, awake, baseCurrency);

  const table = useRatesStore((state) => state.table);
  const { data: accounts } = useLiveData(
    () => accountListQuery(),
    ['accounts'],
  );

  const openingTotal = useMemo(
    () =>
      (accounts ?? [])
        .filter((account) => accountId === null || account.id === accountId)
        .reduce(
          (total, account) =>
            total +
            account.openingBalance *
              rateBetween(account.currency, baseCurrency, table),
          0,
        ),
    [accounts, accountId, baseCurrency, table],
  );

  const { data: tagLinks } = useLiveData(
    () => tagLinkQuery(from, to),
    ['transaction_tags', 'tags', 'transactions'],
    [from, to],
    { enabled: awake },
  );

  const { data: itemLinks } = useLiveData(
    () => itemLinkQuery(from, to),
    ['transaction_items', 'items', 'transactions'],
    [from, to],
    { enabled: awake },
  );

  const { data: budgetRows } = useLiveData(
    () => budgetListQuery(),
    ['budgets', 'categories', 'accounts'],
    [],
    { enabled: awake },
  );

  const { data: carried } = useLiveData(
    () => carriedBeforeQuery(from, baseCurrency, accountId),
    LEDGER,
    [from, baseCurrency, accountId],
    { enabled: awake },
  );

  const earlier = useRangeRows(previous.from, previous.to, awake);

  const rows = useMemo(
    () => (data ?? []).filter((row) => touches(row, accountId)),
    [data, accountId],
  );

  const before = useMemo(
    () => (earlier ?? []).filter((row) => touches(row, accountId)),
    [earlier, accountId],
  );

  return {
    loading: data === undefined,
    baseCurrency,
    highlights: useMemo(
      () =>
        highlightsOf(rows, before, baseCurrency, {
          uncategorised: t('categories.other'),
          unnamed: t('reports.unnamed'),
        }),
      [rows, before, baseCurrency, t],
    ),
    items: useMemo(
      () => boughtItems(rows, itemLinks ?? [], baseCurrency),
      [rows, itemLinks, baseCurrency],
    ),
    purchases: useMemo(
      () => wholeLines(rows, baseCurrency),
      [rows, baseCurrency],
    ),
    tagged: useMemo(
      () => taggedTotals(rows, tagLinks ?? [], baseCurrency),
      [rows, tagLinks, baseCurrency],
    ),
    budgetLines: useMemo(
      () =>
        budgetLines((budgetRows ?? []) as BudgetSetting[], rows, {
          baseCurrency,
          rateTo: (currency) => rateBetween(currency, baseCurrency, table),
          unnamed: t('categories.other'),
        }),
      [budgetRows, rows, baseCurrency, table, t],
    ),
    categories: useMemo(
      () => summariseByCategory(rows, baseCurrency, t('categories.other')),
      [rows, baseCurrency, t],
    ),
    fees: useMemo(() => feeReport(rows, baseCurrency), [rows, baseCurrency]),
    flow: useMemo(
      () => cashFlow(rows, baseCurrency, grain),
      [rows, baseCurrency, grain],
    ),
    moved,
    worth: useMemo(
      () =>
        netWorthOverTime(
          rows,
          baseCurrency,
          grain,
          openingTotal + (carried?.[0]?.total ?? 0),
        ),
      [rows, carried, baseCurrency, grain, openingTotal],
    ),
  };
};
