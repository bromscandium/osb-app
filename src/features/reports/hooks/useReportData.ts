import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { CategoryRow } from '@/features/calendar/domain/by-category';
import { summariseByCategory } from '@/features/calendar/domain/by-category';
import {
  cashFlow,
  netWorthOverTime,
  type Grain,
} from '@/features/reports/domain/cash-flow';
import { highlightsOf } from '@/features/reports/domain/highlights';
import {
  resolvePeriod,
  type DatePeriod,
} from '@/features/transactions/domain/period';
import { useLiveData } from '@/hooks/useLiveData';
import { baseAmount } from '@/lib/money/base-amount';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { rateBetween } from '@/features/rates/domain/api';
import { useRatesStore } from '@/store/rates';
import { transactionsBetweenQuery } from '@/lib/db/repositories/transactions';
import { useFormattingStore } from '@/store/formatting';

const LEDGER = ['transactions', 'accounts', 'categories', 'payees'];
const FAR_PAST = '1970-01-01';
const FAR_FUTURE = '9999-12-31T23:59:59.999Z';

const shifted = (from: string, to: string): { from: string; to: string } => {
  const start = Date.parse(from);
  const end = Date.parse(to);
  const span = Number.isFinite(start) && Number.isFinite(end) ? end - start : 0;

  return {
    from: new Date(start - span).toISOString(),
    to: from,
  };
};

export const useReportData = (
  period: DatePeriod,
  grain: Grain,
  custom: { from: string | null; to: string | null } = {
    from: null,
    to: null,
  },
) => {
  const { t } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const range = useMemo(
    () => resolvePeriod(period, new Date(), custom),
    [period, custom],
  );
  const from = range.from ?? FAR_PAST;
  const to = range.to ?? FAR_FUTURE;
  const previous = useMemo(() => shifted(from, to), [from, to]);

  const { data } = useLiveData(
    () => transactionsBetweenQuery(from, to),
    LEDGER,
    [from, to],
  );

  const table = useRatesStore((state) => state.table);
  const { data: accounts } = useLiveData(() => accountListQuery, ['accounts']);

  const openingTotal = useMemo(
    () =>
      (accounts ?? []).reduce(
        (total, account) =>
          total +
          account.openingBalance *
            rateBetween(account.currency, baseCurrency, table),
        0,
      ),
    [accounts, baseCurrency, table],
  );

  const { data: carried } = useLiveData(
    () => transactionsBetweenQuery(FAR_PAST, from),
    LEDGER,
    [from],
  );

  const { data: earlier } = useLiveData(
    () => transactionsBetweenQuery(previous.from, previous.to),
    LEDGER,
    [previous.from, previous.to],
  );

  const rows = useMemo(() => (data ?? []) as CategoryRow[], [data]);
  const before = useMemo(() => (earlier ?? []) as CategoryRow[], [earlier]);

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
    categories: useMemo(
      () => summariseByCategory(rows, baseCurrency, t('categories.other')),
      [rows, baseCurrency, t],
    ),
    flow: useMemo(
      () => cashFlow(rows, baseCurrency, grain),
      [rows, baseCurrency, grain],
    ),
    worth: useMemo(
      () =>
        netWorthOverTime(
          rows,
          baseCurrency,
          grain,
          ((carried ?? []) as CategoryRow[])
            .filter((row) => row.type !== 'transfer')
            .reduce(
              (total, row) => total + Number(baseAmount(row, baseCurrency)),
              openingTotal,
            ),
        ),
      [rows, carried, baseCurrency, grain, openingTotal],
    ),
  };
};
