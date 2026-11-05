import {
  readKey,
  writeApiKey,
  type KeyState,
} from '@/features/settings/domain/key-store';
import type { Credentials } from '@/lib/providers/types';

const slot = (connectionId: string): string => `connection.${connectionId}`;

export type CredentialState =
  { kind: 'empty' } | { kind: 'open'; values: Credentials };

const parse = (text: string): Credentials => {
  try {
    const held: unknown = JSON.parse(text);

    if (typeof held !== 'object' || held === null || Array.isArray(held)) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(held).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string',
      ),
    );
  } catch {
    return {};
  }
};

const shared = (providerId: string): string => `banking.${providerId}`;

export const readCredentials = async (
  connectionId: string,
  providerId?: string,
): Promise<CredentialState> => {
  const state: KeyState = await readKey(slot(connectionId));

  if (state.kind !== 'empty')
    return { kind: 'open', values: parse(state.value) };
  if (!providerId) return { kind: 'empty' };

  const fallback: KeyState = await readKey(shared(providerId));

  if (fallback.kind === 'empty') return { kind: 'empty' };

  return { kind: 'open', values: { token: fallback.value } };
};

export const writeCredentials = (
  connectionId: string,
  values: Credentials,
): Promise<void> => writeApiKey(slot(connectionId), JSON.stringify(values));

export const forgetCredentials = (connectionId: string): Promise<void> =>
  writeApiKey(slot(connectionId), '');
