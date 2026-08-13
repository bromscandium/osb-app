import type { Href } from 'expo-router';

import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface DrawerEntry {
  name: string;
  href?: Href;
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
      {
        name: '(dashboard)',
        labelKey: 'tabs.dashboard',
        icon: 'LayoutDashboard',
      },
      { name: '(connect)/ai', labelKey: 'settings.ai', icon: 'Bot' },
      { name: '(connect)/banks', labelKey: 'tabs.banks', icon: 'Landmark' },
    ],
  },
  {
    key: 'organisation',
    titleKey: 'settings.organisation',
    entries: [
      { name: '(library)/accounts', labelKey: 'tabs.accounts', icon: 'Wallet' },
      {
        name: '(library)/categories',
        labelKey: 'settings.categories',
        icon: 'Shapes',
      },
      { name: '(library)/tags', labelKey: 'settings.tags', icon: 'Tags' },
      { name: '(library)/payees', labelKey: 'settings.payees', icon: 'Users' },
    ],
  },
  {
    key: 'data',
    titleKey: 'settings.data',
    entries: [
      {
        name: '(data)/backup',
        labelKey: 'settings.backup',
        icon: 'DatabaseBackup',
      },
      {
        name: '(data)/import-export',
        labelKey: 'settings.importExport',
        icon: 'FileUp',
      },
      {
        name: '(connect)/cloud',
        labelKey: 'settings.cloud',
        icon: 'Cloud',
      },
    ],
  },
  {
    key: 'preferences',
    titleKey: 'settings.title',
    entries: [
      {
        name: '(settings)/currency',
        labelKey: 'currency.title',
        icon: 'Coins',
      },
      {
        name: '(settings)/security',
        labelKey: 'settings.security',
        icon: 'ShieldCheck',
      },
      {
        name: '(settings)/notifications',
        labelKey: 'notifications.title',
        icon: 'Bell',
      },
      {
        name: '(settings)/appearance',
        labelKey: 'settings.appearance',
        icon: 'Palette',
      },
      {
        name: '(settings)/language',
        labelKey: 'settings.language',
        icon: 'Globe',
      },
    ],
  },
  {
    key: 'help',
    titleKey: 'settings.help',
    entries: [
      { name: '(settings)/faq', labelKey: 'settings.faq', icon: 'BookOpen' },
      { name: '(settings)/about', labelKey: 'settings.about', icon: 'Info' },
    ],
  },
];
