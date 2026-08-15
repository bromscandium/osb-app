import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface CloudService {
  id: string;
  name: string;
  providerId: string | null;
  icon: IconName;
  hintKey: TranslationKey;
}

export const cloudServices: readonly CloudService[] = [
  {
    id: 'gdrive',
    name: 'Google Drive',
    providerId: 'gdrive',
    icon: 'Cloud',
    hintKey: 'cloud.hintDrive',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    providerId: 'dropbox',
    icon: 'Cloud',
    hintKey: 'cloud.hintDropbox',
  },
  {
    id: 'onedrive',
    name: 'OneDrive',
    providerId: 'onedrive',
    icon: 'Cloud',
    hintKey: 'cloud.hintOnedrive',
  },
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
];

export const cloudServiceById = (id: string | null): CloudService | null =>
  cloudServices.find((service) => service.id === id) ?? null;
