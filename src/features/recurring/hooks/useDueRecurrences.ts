import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/overlays/Toast';
import { postDueRecurrences } from '@/lib/db/repositories/recurrences';
import { useBudgetWatch } from '@/features/budgets/hooks/useBudgetWatch';
import { useRecurringReminders } from './useRecurringReminders';
import { useRatesStore } from '@/store/rates';
import { useFormattingStore } from '@/store/formatting';

export const useDueRecurrences = (): void => {
  const { t } = useTranslation();
  const toast = useToast();
  const attempted = useRef(false);
  const watchBudgets = useBudgetWatch();
  const remind = useRecurringReminders();

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;

    void postDueRecurrences(
      new Date(),
      useRatesStore.getState().table,
      useFormattingStore.getState().baseCurrency,
    ).then(async (summary) => {
      if (summary.posted > 0) {
        await watchBudgets();

        toast(t('recurring.posted', { count: summary.posted }), 'success');
      }

      await remind();
    });
  }, [toast, t, watchBudgets, remind]);
};
