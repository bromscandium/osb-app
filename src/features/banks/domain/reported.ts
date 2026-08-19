import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import type { ExternalAccount } from '@/lib/providers/types';

const keyFor = (connectionId: string): string =>
  `connections.reported.${connectionId}`;

const isAccount = (value: unknown): value is ExternalAccount =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { externalId?: unknown }).externalId === 'string' &&
  typeof (value as { name?: unknown }).name === 'string' &&
  typeof (value as { currency?: unknown }).currency === 'string';

export const readReported = async (
  connectionId: string,
): Promise<ExternalAccount[] | null> => {
  const stored = await readSetting(keyFor(connectionId));
  if (!stored) return null;

  try {
    const held: unknown = JSON.parse(stored);

    return Array.isArray(held) ? held.filter(isAccount) : null;
  } catch {
    return null;
  }
};

export const rememberReported = (
  connectionId: string,
  accounts: readonly ExternalAccount[],
): Promise<unknown> =>
  writeSetting(keyFor(connectionId), JSON.stringify(accounts));

export const forgetReported = (connectionId: string): Promise<unknown> =>
  writeSetting(keyFor(connectionId), '');
