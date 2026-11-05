import type { TranslationKey } from '@/lib/i18n/keys';
import type { AutoStatus } from '@/lib/db/schema/connections';
import type {
  ExternalAccount,
  DateRange,
  ExternalTx,
  PartialStatement,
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
import { backlogKey, planReads, readBacklog, type Planned } from './backlog';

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

type Reader = (
  credentials: Record<string, string>,
  account: string,
  range: DateRange,
) => Promise<ProviderResult<ExternalTx[]>>;

type PlannedRead =
  | {
      ok: true;
      collected: Map<string, ExternalTx>;
      backlog: Record<string, DateRange>;
    }
  | { ok: false; failure: ProviderFailure };

const takenRows = (
  result: ProviderResult<ExternalTx[]>,
):
  | { rows: readonly ExternalTx[]; partial: PartialStatement | null }
  | { failure: ProviderFailure } => {
  if (result.ok) return { rows: result.value, partial: null };

  const partial = result.error.partial;

  return partial
    ? { rows: partial.rows, partial }
    : { failure: result.error.kind };
};

const readPlanned = async (
  plans: readonly Planned<{ externalId: string | null; currency: string }>[],
  credentials: Record<string, string>,
  reads: Reader,
): Promise<PlannedRead> => {
  const collected = new Map<string, ExternalTx>();
  const backlog: Record<string, DateRange> = {};
  let open = true;

  for (const plan of plans) {
    if (!open) {
      backlog[plan.externalId] = plan.want;
      continue;
    }

    const result = await reads(
      { ...credentials, currency: plan.account.currency },
      plan.externalId,
      plan.want,
    );
    const taken = takenRows(result);
    if ('failure' in taken) return { ok: false, failure: taken.failure };

    for (const entry of taken.rows) collected.set(entry.externalId, entry);

    if (taken.partial) {
      backlog[plan.externalId] = taken.partial.remaining;
      open = false;
    }
  }

  return { ok: true, collected, backlog };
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
