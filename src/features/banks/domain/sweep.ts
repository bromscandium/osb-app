import { connectionListQuery } from '@/lib/db/repositories/connections';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { draftFirst, DRAFT_FIRST_KEY } from './draft-first';
import type { RateTable } from '@/features/rates/domain/api';
import { readCredentials } from './credentials';
import { syncConnection } from './sync';
import { logger } from '@/lib/log';
import { oneAtATime } from './serial';

const log = logger('bank');

export interface SweepReport {
  synced: number;
  written: number;
  failed: number;
}

export const anythingToSync = async (): Promise<boolean> =>
  (await connectionListQuery()).some((row) => row.enabled);

export const LAST_SWEEP_KEY = 'bank.lastSweepAt';

const sweepEvery = async (
  now: Date,
  table: RateTable | null,
  baseCurrency: string,
): Promise<SweepReport> => {
  await writeSetting(LAST_SWEEP_KEY, now.toISOString());

  const report: SweepReport = { synced: 0, written: 0, failed: 0 };
  const writeAs = draftFirst(await readSetting(DRAFT_FIRST_KEY))
    ? 'draft'
    : 'accepted';

  for (const connection of await connectionListQuery()) {
    if (!connection.enabled) continue;

    const held = await readCredentials(connection.id, connection.providerId);

    if (held.kind !== 'open') {
      log.info('sweep.skipped', {
        provider: connection.providerId,
        reason: held.kind,
      });
      continue;
    }

    const outcome = await syncConnection(
      {
        connectionId: connection.id,
        providerId: connection.providerId,
        seenThrough: connection.seenThrough,
        writeAs,
        table,
        baseCurrency,
        now,
      },
      { ...held.values },
    );

    if (!outcome.ok) {
      log.warn('sweep.failed', {
        provider: connection.providerId,
        failure: outcome.failure,
      });
      report.failed += 1;
      continue;
    }

    log.info('sweep.synced', {
      provider: connection.providerId,
      written: outcome.outcome.written,
    });
    report.synced += 1;
    report.written += outcome.outcome.written;
  }

  return report;
};
export const sweepConnections = oneAtATime(sweepEvery);
