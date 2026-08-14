import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';
import { dropbox } from '@/lib/cloud/dropbox';
import { webdav } from '@/lib/cloud/webdav';
import type { CloudProvider } from '@/lib/cloud/types';

export const cloudProviders: readonly CloudProvider[] = [webdav, dropbox];

export const cloudProviderById = (id: string | null): CloudProvider | null =>
  cloudProviders.find((provider) => provider.id === id) ?? null;

export interface CloudService {
  id: string;
  name: string;
  providerId: string | null;
  icon: IconName;
  hintKey: TranslationKey;
}

export const cloudServices: readonly CloudService[] = [
  {
    id: 'webdav',
    name: 'WebDAV',
    providerId: 'webdav',
    icon: 'Cloud',
    hintKey: 'cloud.hintWebdav',
  },
  {
    id: 'nextcloud',
    name: 'Nextcloud',
    providerId: 'webdav',
    icon: 'Cloud',
    hintKey: 'cloud.hintNextcloud',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    providerId: 'dropbox',
    icon: 'Cloud',
    hintKey: 'cloud.hintDropbox',
  },
  {
    id: 'gdrive',
    name: 'Google Drive',
    providerId: null,
    icon: 'Cloud',
    hintKey: 'cloud.hintDrive',
  },
];

export const cloudServiceById = (id: string | null): CloudService | null =>
  cloudServices.find((service) => service.id === id) ?? null;
