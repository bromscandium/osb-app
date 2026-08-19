import { readKey } from '@/features/settings/domain/key-store';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { vendorById } from '@/lib/ai/registry';
import type { AiVendor } from '@/lib/ai/types';

const KEYS = { vendor: 'ai.vendor', model: 'ai.model' } as const;

export const READY = ['ai', 'ready'];

export interface AiChoice {
  vendor: AiVendor;
  model: string;
}

export const chosenVendorId = (): Promise<string | null> =>
  readSetting(KEYS.vendor);

export const chosenModel = (): Promise<string | null> =>
  readSetting(KEYS.model);

export const setChoice = async (
  vendorId: string,
  model: string,
): Promise<void> => {
  await writeSetting(KEYS.vendor, vendorId);
  await writeSetting(KEYS.model, model);
};

export const readChoice = async (): Promise<AiChoice | null> => {
  const vendor = vendorById(await chosenVendorId());
  if (!vendor) return null;

  const stored = await chosenModel();
  const model =
    stored && vendor.models.includes(stored)
      ? stored
      : (vendor.models[0] ?? '');

  return model.length > 0 ? { vendor, model } : null;
};

export type ReadyState =
  | { kind: 'ready'; choice: AiChoice; key: string }
  | { kind: 'noVendor' }
  | { kind: 'locked'; choice: AiChoice }
  | { kind: 'noKey'; choice: AiChoice };

export const readReady = async (): Promise<ReadyState> => {
  const choice = await readChoice();
  if (!choice) return { kind: 'noVendor' };

  const state = await readKey(choice.vendor.keySlot);

  if (state.kind === 'open') return { kind: 'ready', choice, key: state.value };

  return state.kind === 'locked'
    ? { kind: 'locked', choice }
    : { kind: 'noKey', choice };
};
