import type { TranslationKey } from '@/lib/i18n/keys';
import type { AutoStatus } from '@/lib/db/schema/connections';
import type {
  ExternalAccount,
  ExternalTx,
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

  const reads = provider.fetchTransactions.bind(provider);

  const linked = await linkedAccountsQuery(settings.connectionId);
  await expireHeld(
    settings.connectionId,
    new Date(settings.now.getTime() - LONGEST_WINDOW_MS).toISOString(),
  );

  const range = rangeSince(settings.now, settings.seenThrough);

  const collected = new Map<string, ExternalTx>();

  for (const account of linked) {
    if (!account.externalId) continue;

    const result = await reads(
      { ...credentials, currency: account.currency },
      account.externalId,
      range,
    );

    if (!result.ok) return { ok: false, failure: result.error.kind };

    for (const entry of result.value) collected.set(entry.externalId, entry);
  }

  const outcome = await asOneChange(() =>
    recordExternal(
      settings.connectionId,
      [...collected.values()],
      settings.table,
      settings.baseCurrency,
      settings.writeAs,
    ),
  );

  const newest = newestOf(
    [...collected.values()].map((entry) => entry.occurredAt),
  );

  await markConnectionSynced(
    settings.connectionId,
    settings.now.toISOString(),
    newest,
  );

  return { ok: true, outcome };
};
