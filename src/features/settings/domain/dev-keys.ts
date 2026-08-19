import { readChoice, setChoice } from '@/features/ai/domain/choice';
import { readKey, writeApiKey } from '@/features/settings/domain/key-store';
import { gemini } from '@/lib/ai/gemini';

const MONOBANK_SLOT = 'banking.monobank';

const held = (value: string | undefined): string | null => {
  const text = value?.trim();

  return text && text.length > 0 ? text : null;
};

const fill = async (slot: string, value: string | null): Promise<boolean> => {
  if (!value) return false;

  const state = await readKey(slot);
  if (state.kind !== 'empty') return false;

  return (await writeApiKey(slot, value)) === 'written';
};

export const seedDevKeys = async (): Promise<void> => {
  if (!__DEV__) return;

  const aiKey = held(process.env.EXPO_PUBLIC_OSB_AI_KEY);
  const written = await fill(gemini.keySlot, aiKey);

  await fill(MONOBANK_SLOT, held(process.env.EXPO_PUBLIC_OSB_MONOBANK_TOKEN));

  if (!written) return;
  if (await readChoice()) return;

  const model = held(process.env.EXPO_PUBLIC_OSB_AI_MODEL);
  const chosen =
    model && gemini.models.includes(model) ? model : (gemini.models[0] ?? '');

  if (chosen.length > 0) await setChoice(gemini.id, chosen);
};
