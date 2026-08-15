import { KEY_SLOTS } from '@/features/settings/domain/api-keys';
import {
  openFromVault,
  readSecret,
  sealForVault,
  vaultExists,
  vaultKey,
  writeSecret,
} from '@/lib/secrets';

const SEALED = 'v1:';

const isSealed = (stored: string): boolean => stored.startsWith(SEALED);

export type KeyState =
  { kind: 'empty' } | { kind: 'open'; value: string } | { kind: 'locked' };

export const readKey = async (id: string): Promise<KeyState> => {
  const stored = await readSecret(id);
  if (!stored) return { kind: 'empty' };
  if (!isSealed(stored)) return { kind: 'open', value: stored };

  const opened = await openFromVault(stored.slice(SEALED.length));
  if (opened !== null) return { kind: 'open', value: opened };

  return (await vaultExists()) ? { kind: 'locked' } : { kind: 'empty' };
};

export const readApiKey = async (id: string): Promise<string | null> => {
  const state = await readKey(id);

  return state.kind === 'open' ? state.value : null;
};

export type WriteOutcome = 'written' | 'locked';

export const writeApiKey = async (
  id: string,
  value: string,
): Promise<WriteOutcome> => {
  const trimmed = value.trim();
  const sealed = trimmed.length === 0 ? null : await sealForVault(trimmed);

  if (sealed === null && (await vaultExists())) return 'locked';

  if (trimmed.length === 0) {
    await writeSecret(id, '');
    return 'written';
  }

  await writeSecret(id, sealed ? `${SEALED}${sealed}` : trimmed);

  return 'written';
};

export const sealEveryKey = async (): Promise<void> => {
  if (!(await vaultKey())) return;

  for (const slot of KEY_SLOTS) {
    const stored = await readSecret(slot.id);
    if (!stored || isSealed(stored)) continue;

    await writeApiKey(slot.id, stored);
  }
};
