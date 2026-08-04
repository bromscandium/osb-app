import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/customs/CustomToast';
import { postDueRecurrences } from './queries';

export const useDueRecurrences = (): void => {
  const { t } = useTranslation();
  const toast = useToast();
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;

    void postDueRecurrences().then((summary) => {
      if (summary.posted > 0) {
        toast(t('recurring.posted', { count: summary.posted }), 'success');
      }
    });
  }, [toast, t]);
};
