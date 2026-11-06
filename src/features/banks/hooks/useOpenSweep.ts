import { useEffect } from 'react';
import { AppState } from 'react-native';

import { sweepOnOpen } from '@/features/banks/domain/open-sweep';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';

export const useOpenSweep = (ready: boolean): void => {
  useEffect(() => {
    if (!ready) return;

    const look = () => {
      void sweepOnOpen(
        new Date(),
        useRatesStore.getState().table,
        useFormattingStore.getState().baseCurrency,
      );
    };

    look();

    const woke = AppState.addEventListener('change', (next) => {
      if (next === 'active') look();
    });

    return () => woke.remove();
  }, [ready]);
};
