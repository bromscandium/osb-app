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
    icon: 'GoogleDrive',
    hintKey: 'cloud.hintDrive',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    providerId: 'dropbox',
    icon: 'Dropbox',
    hintKey: 'cloud.hintDropbox',
  },
  {
    id: 'onedrive',
    name: 'OneDrive',
    providerId: 'onedrive',
    icon: 'OneDrive',
    hintKey: 'cloud.hintOnedrive',
  },
];

export const cloudServiceById = (id: string | null): CloudService | null =>
  cloudServices.find((service) => service.id === id) ?? null;
