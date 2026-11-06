import { readSetting } from '@/lib/db/repositories/settings';
import type { RateTable } from '@/features/rates/domain/api';
import { errorName, logger } from '@/lib/log';
import { sweepDue } from './throttle';
import { LAST_SWEEP_KEY, sweepConnections, type SweepReport } from './sweep';

const log = logger('bank');

export const sweepOnOpen = async (
  now: Date,
  table: RateTable | null,
  baseCurrency: string,
): Promise<SweepReport | null> => {
  if (!sweepDue(await readSetting(LAST_SWEEP_KEY), now)) {
    log.debug('open.throttled');
    return null;
  }

  try {
    const report = await sweepConnections(now, table, baseCurrency);
    log.info('open.swept', { ...report });

    return report;
  } catch (failure) {
    log.warn('open.failed', { error: errorName(failure) });

    return null;
  }
};
