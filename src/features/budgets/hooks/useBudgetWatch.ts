import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { categoryLabel } from '@/features/categories/domain/system';
import { rateBetween } from '@/features/rates/domain/api';
import {
  freshAlerts,
  stagesOf,
  type BudgetStage,
} from '@/features/budgets/domain/alerts';
import { readBudgets } from '@/features/budgets/domain/state';
import { budgetListQuery } from '@/lib/db/repositories/budgets';
import { spendingRowsQuery } from '@/lib/db/repositories/transactions';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { useNotify } from '@/providers/NoticeProvider';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';

const SEEN = 'budgets.seenStages';

const readSeen = async (): Promise<Record<string, BudgetStage>> => {
  const stored = await readSetting(SEEN);
  if (!stored) return {};

  try {
    return JSON.parse(stored) as Record<string, BudgetStage>;
  } catch {
    return {};
  }
};

export const useBudgetWatch = (): (() => Promise<void>) => {
  const { t } = useTranslation();
  const notify = useNotify();

  return useCallback(async () => {
    const [budgets, rows, seen] = await Promise.all([
      budgetListQuery(),
      spendingRowsQuery(),
      readSeen(),
    ]);

    const baseCurrency = useFormattingStore.getState().baseCurrency;
    const table = useRatesStore.getState().table;

    const states = readBudgets(budgets, rows, {
      names: (budget) =>
        categoryLabel(budget.categoryId, budget.categoryName ?? '', t),
      baseCurrency,
      rateTo: (currency) => rateBetween(currency, baseCurrency, table),
      today: new Date(),
    });

    for (const alert of freshAlerts(states, seen)) {
      notify(alert.stage === 'over' ? 'budgetOver' : 'budgetNear', {
        title: t(
          alert.stage === 'over' ? 'budgets.overTitle' : 'budgets.nearTitle',
        ),
        body: t(
          alert.stage === 'over' ? 'budgets.overBody' : 'budgets.nearBody',
          { name: alert.name },
        ),
      });
    }

    await writeSetting(SEEN, JSON.stringify(stagesOf(states)));
  }, [notify, t]);
};
