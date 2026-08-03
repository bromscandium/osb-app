import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface DrawerEntry {
  name: string;
  labelKey: TranslationKey;
  icon: IconName;
}

export interface DrawerGroup {
  key: string;
  titleKey?: TranslationKey;
  entries: DrawerEntry[];
}

export const DRAWER_GROUPS: DrawerGroup[] = [
  {
    key: 'main',
    entries: [
      { name: '(tabs)', labelKey: 'tabs.transactions', icon: 'Receipt' },
    ],
  },
  {
    key: 'organisation',
    titleKey: 'settings.organisation',
    entries: [
      { name: 'categories', labelKey: 'settings.categories', icon: 'Shapes' },
      { name: 'tags', labelKey: 'settings.tags', icon: 'Tags' },
    ],
  },
  {
    key: 'data',
    titleKey: 'settings.data',
    entries: [
      { name: 'backup', labelKey: 'settings.backup', icon: 'DatabaseBackup' },
      {
        name: 'import-export',
        labelKey: 'settings.importExport',
        icon: 'FileUp',
      },
      {
        name: 'connections',
        labelKey: 'settings.connections',
        icon: 'Landmark',
      },
    ],
  },
  {
    key: 'preferences',
    titleKey: 'settings.general',
    entries: [
      { name: 'ai', labelKey: 'settings.ai', icon: 'Bot' },
      { name: 'security', labelKey: 'settings.appLock', icon: 'ShieldCheck' },
      { name: 'appearance', labelKey: 'settings.appearance', icon: 'Palette' },
      { name: 'language', labelKey: 'settings.language', icon: 'Globe' },
    ],
  },
];

export const DRAWER_ROUTE_NAMES = DRAWER_GROUPS.flatMap((group) =>
  group.entries.map((entry) => entry.name),
);
