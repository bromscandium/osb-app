import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/components/overlays/Toast';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';

export const useDailyRates = (enabled: boolean): void => {
  const { t } = useTranslation();
  const toast = useToast();

  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const hydrateRates = useRatesStore((state) => state.hydrate);
  const refreshOnOpen = useRatesStore((state) => state.refreshOnOpen);

  const attempted = useRef(false);

  useEffect(() => {
    if (!enabled || attempted.current) return;
    attempted.current = true;

    const run = async () => {
      await hydrateRates();

      try {
        const table = await refreshOnOpen(baseCurrency);
        if (table) toast(t('rates.updated'), 'success');
      } catch {
        toast(t('rates.unavailable'), 'error');
      }
    };

    void run();
  }, [enabled, baseCurrency, hydrateRates, refreshOnOpen, toast, t]);
};
