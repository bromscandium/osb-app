import { connectionListQuery } from '@/lib/db/repositories/connections';
import { readSetting } from '@/lib/db/repositories/settings';
import { draftFirst, DRAFT_FIRST_KEY } from './draft-first';
import type { RateTable } from '@/features/rates/domain/api';
import { readCredentials } from './credentials';
import { syncConnection } from './sync';

export interface SweepReport {
  synced: number;
  written: number;
  failed: number;
  locked: number;
}

export const anythingToSync = async (): Promise<boolean> =>
  (await connectionListQuery()).some((row) => row.enabled);

export const sweepConnections = async (
  now: Date,
  table: RateTable | null,
  baseCurrency: string,
): Promise<SweepReport> => {
  const report: SweepReport = { synced: 0, written: 0, failed: 0, locked: 0 };
  const writeAs = draftFirst(await readSetting(DRAFT_FIRST_KEY))
    ? 'draft'
    : 'accepted';

  for (const connection of await connectionListQuery()) {
    if (!connection.enabled) continue;

    const held = await readCredentials(connection.id, connection.providerId);

    if (held.kind !== 'open') {
      if (held.kind === 'locked') report.locked += 1;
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
      report.failed += 1;
      continue;
    }

    report.synced += 1;
    report.written += outcome.outcome.written;
  }

  return report;
};
