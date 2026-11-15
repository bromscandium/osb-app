import { readKey } from '@/features/settings/domain/key-store';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import { aiVendors, vendorById } from '@/lib/ai/registry';
import type { AiVendor } from '@/lib/ai/types';

const KEYS = { vendor: 'ai.vendor', model: 'ai.model' } as const;

export const READY = ['ai', 'ready'];

export interface AiChoice {
  vendor: AiVendor;
  model: string;
}

export const chosenVendorId = (): Promise<string | null> =>
  readSetting(KEYS.vendor);

const modelKey = (vendorId: string) => `${KEYS.model}.${vendorId}`;

export const vendorModel = async (vendorId: string): Promise<string | null> =>
  (await readSetting(modelKey(vendorId))) ?? null;

export const setVendorModel = (
  vendorId: string,
  model: string,
): Promise<void> => writeSetting(modelKey(vendorId), model.trim());

export const setChoice = (vendorId: string): Promise<void> =>
  writeSetting(KEYS.vendor, vendorId);

export const readChoice = async (): Promise<AiChoice | null> => {
  const vendor = vendorById(await chosenVendorId());
  if (!vendor) return null;

  const stored = await vendorModel(vendor.id);
  const model = stored || (vendor.models[0] ?? '');

  return model.length > 0 ? { vendor, model } : null;
};

export type ReadyState =
  | { kind: 'ready'; choice: AiChoice; key: string }
  | { kind: 'noVendor' }
  | { kind: 'noKey'; choice: AiChoice };

export const readReady = async (): Promise<ReadyState> => {
  const choice = await readChoice();
  if (!choice) return { kind: 'noVendor' };

  const state = await readKey(choice.vendor.keySlot);

  if (state.kind === 'open') return { kind: 'ready', choice, key: state.value };

  return { kind: 'noKey', choice };
};

export const MODELS = ['ai', 'models'];

export const vendorModels = async (): Promise<Record<string, string>> => {
  const pairs = await Promise.all(
    aiVendors.map(
      async (vendor) =>
        [
          vendor.id,
          (await vendorModel(vendor.id)) || (vendor.models[0] ?? ''),
        ] as const,
    ),
  );

  return Object.fromEntries(pairs);
};
