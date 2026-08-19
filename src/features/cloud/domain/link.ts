import { readKey, writeApiKey } from '@/features/settings/domain/key-store';
import { readSetting, writeSetting } from '@/lib/db/repositories/settings';
import type { Credentials } from '@/lib/providers/types';

const KEYS = {
  service: 'cloud.service',
  auto: 'cloud.autoUpload',
  lastUpload: 'cloud.lastUploadAt',
} as const;

const slot = (serviceId: string): string => `cloud.${serviceId}`;

export type LinkState =
  | { kind: 'none' }
  | { kind: 'locked'; serviceId: string }
  | { kind: 'open'; serviceId: string; values: Credentials };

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

export const chosenService = (): Promise<string | null> =>
  readSetting(KEYS.service);

export const readLink = async (): Promise<LinkState> => {
  const serviceId = await chosenService();
  if (!serviceId) return { kind: 'none' };

  const state = await readKey(slot(serviceId));

  if (state.kind === 'empty') return { kind: 'none' };
  if (state.kind === 'locked') return { kind: 'locked', serviceId };

  return { kind: 'open', serviceId, values: parse(state.value) };
};

export const holdLink = async (
  serviceId: string,
  values: Credentials,
): Promise<'written' | 'locked'> => {
  const outcome = await writeApiKey(slot(serviceId), JSON.stringify(values));

  if (outcome === 'written') await writeSetting(KEYS.service, serviceId);

  return outcome;
};

export const forgetLink = async (): Promise<void> => {
  const serviceId = await chosenService();

  if (serviceId) await writeApiKey(slot(serviceId), '');

  await writeSetting(KEYS.service, '');
  await writeSetting(KEYS.auto, '');
};

export const uploadsAutomatically = async (): Promise<boolean> =>
  (await readSetting(KEYS.auto)) === 'on';

export const setUploadsAutomatically = (value: boolean): Promise<void> =>
  writeSetting(KEYS.auto, value ? 'on' : '');

export const lastUploadAt = (): Promise<string | null> =>
  readSetting(KEYS.lastUpload);

export const markUploaded = (at: string): Promise<void> =>
  writeSetting(KEYS.lastUpload, at);
