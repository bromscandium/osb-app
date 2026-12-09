import type { TranslationKey } from '@/lib/i18n/keys';
import type { AutoStatus } from '@/lib/db/schema/connections';
import {
  failed,
  type AccountProvider,
  type ExternalAccount,
  type ProviderFailure,
  type ProviderResult,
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
import {
  balancesKey,
  fullReadDue,
  fullReadKey,
  currentBalances,
  readBalances,
  settledBalances,
  worthReading,
  type Balances,
} from './balances';
import { logger } from '@/lib/log';

const log = logger('bank');

export const FAILURE_LABELS: Record<ProviderFailure, TranslationKey> = {
  credentials: 'connections.errorCredentials',
  network: 'connections.errorNetwork',
  rateLimited: 'connections.errorRateLimited',
  malformed: 'connections.errorMalformed',
  unsupported: 'connections.errorUnsupported',
  unavailable: 'connections.errorUnavailable',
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

const balancesNow = async (
  provider: AccountProvider,
  credentials: Record<string, string>,
  linked: readonly unknown[],
): Promise<Balances | null> => {
  if (linked.length === 0) return null;

  const listed = await provider
    .fetchAccounts(credentials)
    .catch(() => failed<ExternalAccount[]>('network'));

  return currentBalances(listed.ok ? listed.value : null);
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

  const backlog = readBacklog(
    await readSetting(backlogKey(settings.connectionId)),
  );
  const recorded = readBalances(
    await readSetting(balancesKey(settings.connectionId)),
  );
  const current = await balancesNow(provider, credentials, linked);
  const full = fullReadDue(
    await readSetting(fullReadKey(settings.connectionId)),
    settings.now,
  );
  const plans = planReads(
    worthReading(linked, full ? null : current, { recorded, backlog }),
    backlog,
    range,
  );

  log.info('sync.planned', {
    provider: settings.providerId,
    linked: linked.length,
    read: plans.length,
    skipped: linked.length - plans.length,
    balances: current !== null,
    full,
  });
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

  await writeSetting(
    balancesKey(settings.connectionId),
    JSON.stringify(
      settledBalances(recorded, current, {
        externalIds: plans.map((plan) => plan.externalId),
        left: read.backlog,
      }),
    ),
  );

  if (full) {
    await writeSetting(
      fullReadKey(settings.connectionId),
      settings.now.toISOString(),
    );
  }

  await markConnectionSynced(
    settings.connectionId,
    settings.now.toISOString(),
    newest,
  );

  return { ok: true, outcome };
};
