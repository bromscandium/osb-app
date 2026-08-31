import { useCallback, useState } from 'react';

import { sweepConnections } from '@/features/banks/domain/sweep';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';

export interface ManualSweep {
  syncing: boolean;
  sync: () => Promise<void>;
}

export const useManualSweep = (): ManualSweep => {
  const [syncing, setSyncing] = useState(false);
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const table = useRatesStore((state) => state.table);

  const sync = useCallback(async () => {
    if (syncing) return;

    setSyncing(true);

    await sweepConnections(new Date(), table, baseCurrency).catch(
      () => undefined,
    );

    setSyncing(false);
  }, [syncing, table, baseCurrency]);

  return { syncing, sync };
};
