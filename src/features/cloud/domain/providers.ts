import { dropbox } from '@/lib/cloud/dropbox';
import { gdrive } from '@/lib/cloud/gdrive';
import { onedrive } from '@/lib/cloud/onedrive';
import type { CloudProvider } from '@/lib/cloud/types';

export const cloudProviders: readonly CloudProvider[] = [
  gdrive,
  dropbox,
  onedrive,
];

export const cloudProviderById = (id: string | null): CloudProvider | null =>
  cloudProviders.find((provider) => provider.id === id) ?? null;
