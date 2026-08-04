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
    titleKey: 'settings.general',
    entries: [
      { name: '(tabs)', labelKey: 'tabs.dashboard', icon: 'LayoutDashboard' },
      { name: 'ai', labelKey: 'settings.ai', icon: 'Bot' },
    ],
  },
  {
    key: 'organisation',
    titleKey: 'settings.organisation',
    entries: [
      { name: 'categories', labelKey: 'settings.categories', icon: 'Shapes' },
      { name: 'tags', labelKey: 'settings.tags', icon: 'Tags' },
      {
        name: 'connections',
        labelKey: 'settings.connections',
        icon: 'Landmark',
      },
      { name: 'currency', labelKey: 'currency.title', icon: 'Coins' },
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
    ],
  },
  {
    key: 'preferences',
    titleKey: 'settings.title',
    entries: [
      { name: 'security', labelKey: 'settings.security', icon: 'ShieldCheck' },
      { name: 'appearance', labelKey: 'settings.appearance', icon: 'Palette' },
      { name: 'language', labelKey: 'settings.language', icon: 'Globe' },
      { name: 'about', labelKey: 'settings.about', icon: 'Info' },
    ],
  },
];
