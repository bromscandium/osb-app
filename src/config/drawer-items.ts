import type { Href } from 'expo-router';

import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface DrawerEntry {
  name: string;
  href?: Href;
  labelKey: TranslationKey;
  icon: IconName;
  stacked?: boolean;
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
      {
        name: '(connect)/ai',
        labelKey: 'settings.ai',
        icon: 'Bot',
        stacked: true,
      },
      { name: '(connect)/banks', labelKey: 'tabs.banks', icon: 'Landmark' },
      {
        name: '(data)/storage',
        labelKey: 'data.title',
        icon: 'DatabaseBackup',
      },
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
    key: 'preferences',
    titleKey: 'settings.title',
    entries: [
      {
        name: '(settings)/transactions',
        labelKey: 'transactions.settings',
        icon: 'Receipt',
      },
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
      {
        name: '(help)/faq',
        href: '/faq',
        labelKey: 'settings.faq',
        icon: 'BookOpen',
      },
      {
        name: '(settings)/donate',
        labelKey: 'about.donate',
        icon: 'HandCoins',
      },
      { name: '(settings)/about', labelKey: 'settings.about', icon: 'Info' },
    ],
  },
];
