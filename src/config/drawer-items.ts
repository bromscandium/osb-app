import type { Href } from 'expo-router';

import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface DrawerEntry {
  name: string;
  href: Href;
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
        href: '/',
        labelKey: 'tabs.dashboard',
        icon: 'LayoutDashboard',
      },
      {
        name: '(connect)/ai',
        href: '/ai',
        labelKey: 'settings.ai',
        icon: 'Bot',
      },
      {
        name: '(connect)/banks',
        href: '/banks',
        labelKey: 'tabs.banks',
        icon: 'Landmark',
      },
      {
        name: '(data)/storage',
        href: '/storage',
        labelKey: 'data.title',
        icon: 'DatabaseBackup',
      },
    ],
  },
  {
    key: 'organisation',
    titleKey: 'settings.organisation',
    entries: [
      {
        name: '(library)/accounts',
        href: '/accounts',
        labelKey: 'tabs.accounts',
        icon: 'Wallet',
      },
      {
        name: '(library)/categories',
        href: '/categories',
        labelKey: 'settings.categories',
        icon: 'Shapes',
      },
      {
        name: '(library)/tags',
        href: '/tags',
        labelKey: 'settings.tags',
        icon: 'Tags',
      },
      {
        name: '(library)/payees',
        href: '/payees',
        labelKey: 'settings.payees',
        icon: 'Users',
      },
    ],
  },
  {
    key: 'preferences',
    titleKey: 'settings.title',
    entries: [
      {
        name: '(settings)/transactions',
        href: '/transactions',
        labelKey: 'transactions.settings',
        icon: 'Receipt',
      },
      {
        name: '(settings)/currency',
        href: '/currency',
        labelKey: 'currency.title',
        icon: 'Coins',
      },
      {
        name: '(settings)/security',
        href: '/security',
        labelKey: 'settings.security',
        icon: 'ShieldCheck',
      },
      {
        name: '(settings)/notifications',
        href: '/notifications',
        labelKey: 'notifications.title',
        icon: 'Bell',
      },
      {
        name: '(settings)/appearance',
        href: '/appearance',
        labelKey: 'settings.appearance',
        icon: 'Palette',
      },
      {
        name: '(settings)/language',
        href: '/language',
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
        href: '/donate',
        labelKey: 'about.donate',
        icon: 'HandCoins',
      },
      {
        name: '(settings)/about',
        href: '/about',
        labelKey: 'settings.about',
        icon: 'Info',
      },
    ],
  },
];
