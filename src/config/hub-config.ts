import type { Href } from 'expo-router';

import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface NodeDefinition {
  name: string;
  labelKey: TranslationKey;
  icon: IconName;
}

export const NODES: NodeDefinition[] = [
  { name: 'assistant', labelKey: 'settings.ai', icon: 'Bot' },
  { name: '(dashboard)', labelKey: 'tabs.dashboard', icon: 'LayoutDashboard' },
  { name: 'settings', labelKey: 'settings.title', icon: 'Settings' },
];

export const HOME_NODE = '(dashboard)';

export interface HubEntry {
  href: Extract<Href, string>;
  labelKey: TranslationKey;
  icon: IconName;
  tint: string;
}

export const ORGANISE_ENTRIES: HubEntry[] = [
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
    href: '/items',
    labelKey: 'settings.items',
    icon: 'Users',
    tint: '#8A63D2',
  },
];

export const SETTINGS_ENTRIES: HubEntry[] = [
  {
    href: '/transactions',
    labelKey: 'transactions.settings',
    icon: 'Receipt',
    tint: '#3A7DF0',
  },
  {
    href: '/ai/setup',
    labelKey: 'settings.ai',
    icon: 'Bot',
    tint: '#8A63D2',
  },
  {
    href: '/banks',
    labelKey: 'tabs.banks',
    icon: 'Landmark',
    tint: '#2FA8A0',
  },
  {
    href: '/currency',
    labelKey: 'currency.title',
    icon: 'Coins',
    tint: '#D9A03A',
  },
  {
    href: '/security',
    labelKey: 'settings.security',
    icon: 'ShieldCheck',
    tint: '#3FA46A',
  },
  {
    href: '/api-keys',
    labelKey: 'settings.apiKeys',
    icon: 'KeyRound',
    tint: '#B8478F',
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
    tint: '#E0793A',
  },
  {
    href: '/language',
    labelKey: 'settings.language',
    icon: 'Globe',
    tint: '#4FA3D9',
  },
  {
    href: '/storage',
    labelKey: 'data.title',
    icon: 'DatabaseBackup',
    tint: '#6B7A8F',
  },
];

const HELP_ENTRIES: HubEntry[] = [
  {
    href: '/faq',
    labelKey: 'settings.faq',
    icon: 'BookOpen',
    tint: '#3A7DF0',
  },
  {
    href: '/about',
    labelKey: 'settings.about',
    icon: 'Info',
    tint: '#8A63D2',
  },
];

export interface HubGroup {
  key: string;
  titleKey: TranslationKey;
  entries: readonly HubEntry[];
}

export const SETTINGS_GROUPS: HubGroup[] = [
  {
    key: 'ledger',
    titleKey: 'settings.organisation',
    entries: ORGANISE_ENTRIES,
  },
  { key: 'system', titleKey: 'settings.general', entries: SETTINGS_ENTRIES },
  { key: 'help', titleKey: 'settings.help', entries: HELP_ENTRIES },
];

export const ASSISTANT_NODE = 'assistant';
export const SETTINGS_NODE = 'settings';

const ALONE: Pick<NodeDefinition, 'labelKey' | 'icon'> = {
  labelKey: 'tabs.transactions',
  icon: 'Receipt',
};

export const nodesFor = (folders: readonly string[]): NodeDefinition[] =>
  folders.length > 1
    ? NODES
    : NODES.map((node) =>
        node.name === HOME_NODE ? { ...node, ...ALONE } : node,
      );
