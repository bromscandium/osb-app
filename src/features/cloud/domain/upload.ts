import { cloudProviderById } from '@/features/cloud/domain/providers';
import { backupBundle, listBackups } from '@/features/data/domain/backups';
import type { ProviderFailure } from '@/lib/providers/types';
import type { TranslationKey } from '@/lib/i18n/keys';
import { cloudServiceById } from './services';
import { markUploaded, readLink, uploadsAutomatically } from './link';

export const CLOUD_FAILURES: Record<ProviderFailure, TranslationKey> = {
  credentials: 'cloud.errorCredentials',
  network: 'cloud.errorNetwork',
  rateLimited: 'cloud.errorRateLimited',
  malformed: 'cloud.errorMalformed',
  unsupported: 'cloud.errorUnsupported',
};

export type UploadReport =
  | { kind: 'uploaded'; name: string }
  | { kind: 'nothing' }
  | { kind: 'off' }
  | { kind: 'locked' }
  | { kind: 'failed'; failure: ProviderFailure };

export const uploadNewest = async (
  now: Date = new Date(),
): Promise<UploadReport> => {
  const link = await readLink();

  if (link.kind === 'none') return { kind: 'off' };
  if (link.kind === 'locked') return { kind: 'locked' };

  const service = cloudServiceById(link.serviceId);
  const provider = cloudProviderById(service?.providerId ?? null);

  if (!provider) return { kind: 'failed', failure: 'unsupported' };

  const [newest] = listBackups();
  if (!newest) return { kind: 'nothing' };

  const bundle = await backupBundle(newest);
  if (!bundle) return { kind: 'nothing' };

  const result = await provider.upload(
    link.values,
    `${newest.name}.zip`,
    bundle.uri,
  );

  if (!result.ok) return { kind: 'failed', failure: result.error.kind };

  await markUploaded(now.toISOString());

  return { kind: 'uploaded', name: result.value.name };
};

export const uploadIfWanted = async (
  now: Date = new Date(),
): Promise<UploadReport> => {
  if (!(await uploadsAutomatically())) return { kind: 'off' };

  return uploadNewest(now);
};
