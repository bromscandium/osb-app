import {
  readKey,
  writeApiKey,
  type KeyState,
} from '@/features/settings/domain/key-store';
import type { Credentials } from '@/lib/providers/types';

const slot = (connectionId: string): string => `connection.${connectionId}`;

export type CredentialState =
  | { kind: 'empty' }
  | { kind: 'open'; values: Credentials }
  | { kind: 'locked' };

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

  if (state.kind === 'locked') return { kind: 'locked' };
  if (state.kind !== 'empty')
    return { kind: 'open', values: parse(state.value) };
  if (!providerId) return { kind: 'empty' };

  const fallback: KeyState = await readKey(shared(providerId));

  if (fallback.kind === 'locked') return { kind: 'locked' };
  if (fallback.kind === 'empty') return { kind: 'empty' };

  return { kind: 'open', values: { token: fallback.value } };
};

export const writeCredentials = (
  connectionId: string,
  values: Credentials,
): Promise<'written' | 'locked'> =>
  writeApiKey(slot(connectionId), JSON.stringify(values));

export const forgetCredentials = (connectionId: string): Promise<unknown> =>
  writeApiKey(slot(connectionId), '');
