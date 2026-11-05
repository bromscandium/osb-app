import { readSecret, writeSecret } from '@/lib/secrets';

const LEGACY_SEALED = 'v1:';

export type KeyState = { kind: 'empty' } | { kind: 'open'; value: string };

export const readKey = async (id: string): Promise<KeyState> => {
  const stored = await readSecret(id);
  if (!stored || stored.startsWith(LEGACY_SEALED)) return { kind: 'empty' };

  return { kind: 'open', value: stored };
};

export const readApiKey = async (id: string): Promise<string | null> => {
  const state = await readKey(id);

  return state.kind === 'open' ? state.value : null;
};

export const writeApiKey = async (id: string, value: string): Promise<void> => {
  await writeSecret(id, value.trim());
};
