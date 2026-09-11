import type { Href } from 'expo-router';

import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface NodeDefinition {
  name: string;
  labelKey: TranslationKey;
  icon: IconName;
}

export const NODES: NodeDefinition[] = [
  { name: '(dashboard)', labelKey: 'tabs.dashboard', icon: 'LayoutDashboard' },
  { name: 'organise', labelKey: 'settings.organisation', icon: 'Shapes' },
  { name: 'settings', labelKey: 'settings.title', icon: 'Settings' },
  { name: 'help', labelKey: 'settings.help', icon: 'Info' },
];

export const HOME_NODE = '(dashboard)';

export interface HubEntry {
  href: Href;
  labelKey: TranslationKey;
  icon: IconName;
  tint: string;
}

export interface HubSection {
  key: string;
  titleKey?: TranslationKey;
  entries: HubEntry[];
}

export const ORGANISE_SECTIONS: HubSection[] = [
  {
    key: 'ledger',
    entries: [
      {
        href: '/accounts',
        labelKey: 'tabs.accounts',
        icon: 'Wallet',
        tint: '#3A7DF0',
      },
      {
        href: '/categories',
        labelKey: 'settings.categories',
        icon: 'Shapes',
        tint: '#E0793A',
      },
      {
        href: '/tags',
        labelKey: 'settings.tags',
        icon: 'Tags',
        tint: '#3FA46A',
      },
      {
        href: '/payees',
        labelKey: 'settings.payees',
        icon: 'Users',
        tint: '#8A63D2',
      },
    ],
  },
  {
    key: 'sources',
    entries: [
      {
        href: '/banks',
        labelKey: 'tabs.banks',
        icon: 'Landmark',
        tint: '#2FA8A0',
      },
      {
        href: '/storage',
        labelKey: 'data.title',
        icon: 'DatabaseBackup',
        tint: '#C7543F',
      },
    ],
  },
];

export const SETTINGS_SECTIONS: HubSection[] = [
  {
    key: 'ledger',
    entries: [
      {
        href: '/transactions',
        labelKey: 'transactions.settings',
        icon: 'Receipt',
        tint: '#3A7DF0',
      },
      {
        href: '/currency',
        labelKey: 'currency.title',
        icon: 'Coins',
        tint: '#D9A03A',
      },
    ],
  },
  {
    key: 'device',
    entries: [
      {
        href: '/security',
        labelKey: 'settings.security',
        icon: 'ShieldCheck',
        tint: '#3FA46A',
      },
      {
        href: '/notifications',
        labelKey: 'notifications.title',
        icon: 'Bell',
        tint: '#C7543F',
      },
      {
        href: '/appearance',
        labelKey: 'settings.appearance',
        icon: 'Palette',
        tint: '#8A63D2',
      },
      {
        href: '/language',
        labelKey: 'settings.language',
        icon: 'Globe',
        tint: '#2FA8A0',
      },
    ],
  },
];

export const HELP_SECTIONS: HubSection[] = [
  {
    key: 'help',
    entries: [
      {
        href: '/faq',
        labelKey: 'settings.faq',
        icon: 'BookOpen',
        tint: '#3A7DF0',
      },
      {
        href: '/donate',
        labelKey: 'about.donate',
        icon: 'HandCoins',
        tint: '#D9A03A',
      },
      {
        href: '/about',
        labelKey: 'settings.about',
        icon: 'Info',
        tint: '#8A63D2',
      },
    ],
  },
];
