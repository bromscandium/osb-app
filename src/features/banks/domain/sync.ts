import type { TranslationKey } from '@/lib/i18n/keys';
import type { AutoStatus } from '@/lib/db/schema/connections';
import type {
  ExternalAccount,
  ProviderFailure,
  ProviderResult,
} from '@/lib/providers/types';
import { asOneChange } from '@/lib/db/changes';
import { providerById } from '@/lib/providers/registry';
import { LONGEST_WINDOW_MS, newestOf, rangeSince } from './range';
import {
  linkedAccountsQuery,
  expireHeld,
  markConnectionSynced,
  recordExternal,
  type RecordOutcome,
} from '@/lib/db/repositories/connections';
import type { RateTable } from '@/features/rates/domain/api';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { backlogKey, planReads, readBacklog } from './backlog';
import { readPlanned, type Reader } from './read-planned';

export const FAILURE_LABELS: Record<ProviderFailure, TranslationKey> = {
  credentials: 'connections.errorCredentials',
  network: 'connections.errorNetwork',
  rateLimited: 'connections.errorRateLimited',
  malformed: 'connections.errorMalformed',
  unsupported: 'connections.errorUnsupported',
};

export interface SyncSettings {
  connectionId: string;
  providerId: string;
  seenThrough: string | null;
  writeAs: AutoStatus;
  table: RateTable | null;
  baseCurrency: string;
  now: Date;
}

export type SyncReport =
  | { ok: true; outcome: RecordOutcome }
  | { ok: false; failure: ProviderFailure };

export const listAccounts = async (
  providerId: string,
  credentials: Record<string, string>,
): Promise<ProviderResult<ExternalAccount[]>> => {
  const provider = providerById(providerId);

  if (!provider) return { ok: false, error: { kind: 'unsupported' } };

  return provider.fetchAccounts(credentials);
};

export const syncConnection = async (
  settings: SyncSettings,
  credentials: Record<string, string>,
): Promise<SyncReport> => {
  const provider = providerById(settings.providerId);
  if (!provider) return { ok: false, failure: 'unsupported' };

  if (!provider.fetchTransactions) return { ok: false, failure: 'unsupported' };

  const reads: Reader = provider.fetchTransactions.bind(provider);

  const linked = await linkedAccountsQuery(settings.connectionId);
  await expireHeld(
    settings.connectionId,
    new Date(settings.now.getTime() - LONGEST_WINDOW_MS).toISOString(),
  );

  const range = rangeSince(settings.now, settings.seenThrough);

  const plans = planReads(
    linked,
    readBacklog(await readSetting(backlogKey(settings.connectionId))),
    range,
  );
  const read = await readPlanned(plans, credentials, reads);

  if (!read.ok) return { ok: false, failure: read.failure };

  const collected = read.collected;

  const outcome = await asOneChange(() =>
    recordExternal(
      {
        connectionId: settings.connectionId,
        table: settings.table,
        baseCurrency: settings.baseCurrency,
        writeAs: settings.writeAs,
      },
      [...collected.values()],
    ),
  );

  const newest = newestOf(
    [...collected.values()].map((entry) => entry.occurredAt),
  );

  await writeSetting(
    backlogKey(settings.connectionId),
    JSON.stringify(read.backlog),
  );

  await markConnectionSynced(
    settings.connectionId,
    settings.now.toISOString(),
    newest,
  );

  return { ok: true, outcome };
};
