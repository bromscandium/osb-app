import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import {
  freshAlerts,
  stagesOf,
  type BudgetStage,
  type BudgetState,
} from '@/features/budgets/domain/alerts';
import { useNotify } from '@/providers/NoticeProvider';

export const useBudgetAlerts = (
  states: readonly BudgetState[],
  loaded: boolean,
): void => {
  const { t } = useTranslation();
  const notify = useNotify();
  const seen = useRef<Record<string, BudgetStage> | null>(null);

  useEffect(() => {
    if (!loaded || states.length === 0) return;

    if (seen.current === null) {
      seen.current = stagesOf(states);
      return;
    }

    for (const alert of freshAlerts(states, seen.current)) {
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

    seen.current = stagesOf(states);
  }, [states, loaded, notify, t]);
};
