import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/customs/CustomToast';
import { usePreferencesStore } from '@/store/preferences';
import { useRatesStore } from '@/store/rates';

export const useDailyRates = (enabled: boolean): void => {
  const { t } = useTranslation();
  const toast = useToast();

  const baseCurrency = usePreferencesStore((state) => state.baseCurrency);
  const hydrateRates = useRatesStore((state) => state.hydrate);
  const refreshIfStale = useRatesStore((state) => state.refreshIfStale);

  const attempted = useRef(false);

  useEffect(() => {
    if (!enabled || attempted.current) return;
    attempted.current = true;

    const run = async () => {
      await hydrateRates();

      try {
        const table = await refreshIfStale(baseCurrency);
        if (table) toast(t('rates.updated'), 'success');
      } catch {
        toast(t('rates.unavailable'), 'error');
      }
    };

    void run();
  }, [enabled, baseCurrency, hydrateRates, refreshIfStale, toast, t]);
};
