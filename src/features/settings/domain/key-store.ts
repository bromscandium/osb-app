import { KEY_SLOTS } from '@/features/settings/domain/api-keys';
import {
  openFromVault,
  readSecret,
  sealForVault,
  vaultKey,
  writeSecret,
} from '@/lib/secrets';

const SEALED = 'v1:';

export const isSealed = (stored: string): boolean => stored.startsWith(SEALED);

export const readApiKey = async (id: string): Promise<string | null> => {
  const stored = await readSecret(id);
  if (!stored) return null;
  if (!isSealed(stored)) return stored;

  return openFromVault(stored.slice(SEALED.length));
};

export const writeApiKey = async (id: string, value: string): Promise<void> => {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    await writeSecret(id, '');
    return;
  }

  const sealed = await sealForVault(trimmed);

  await writeSecret(id, sealed ? `${SEALED}${sealed}` : trimmed);
};

export const sealEveryKey = async (): Promise<void> => {
  if (!(await vaultKey())) return;

  for (const slot of KEY_SLOTS) {
    const stored = await readSecret(slot.id);
    if (!stored || isSealed(stored)) continue;

    await writeApiKey(slot.id, stored);
  }
};
