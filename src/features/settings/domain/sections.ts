import type { Href } from 'expo-router';

import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface SettingsRow {
  key: string;
  icon: IconName;
  labelKey: TranslationKey;
  href?: Href;
  value?: string;
}

export interface SettingsSection {
  key: string;
  titleKey: TranslationKey;
  hintKey?: TranslationKey;
  rows: SettingsRow[];
}

interface BuildOptions {
  version: string;
}

export const buildSettingsSections = ({
  version,
}: BuildOptions): SettingsSection[] => [
  {
    key: 'general',
    titleKey: 'settings.general',
    rows: [
      {
        key: 'language',
        icon: 'Globe',
        labelKey: 'settings.language',
        href: '/language',
      },
      {
        key: 'appearance',
        icon: 'Palette',
        labelKey: 'settings.appearance',
        href: '/appearance',
      },
    ],
  },
  {
    key: 'organisation',
    titleKey: 'settings.organisation',
    rows: [
      {
        key: 'categories',
        icon: 'Shapes',
        labelKey: 'settings.categories',
        href: '/categories',
      },
      {
        key: 'tags',
        icon: 'Tags',
        labelKey: 'settings.tags',
        href: '/tags',
      },
    ],
  },
  {
    key: 'security',
    titleKey: 'settings.security',
    rows: [
      {
        key: 'lock',
        icon: 'ShieldCheck',
        labelKey: 'settings.appLock',
        href: '/security',
      },
    ],
  },
  {
    key: 'data',
    titleKey: 'settings.data',
    rows: [
      {
        key: 'backup',
        icon: 'DatabaseBackup',
        labelKey: 'settings.backup',
        href: '/backup',
      },
      {
        key: 'importExport',
        icon: 'FileUp',
        labelKey: 'settings.importExport',
        href: '/import-export',
      },
      {
        key: 'connections',
        icon: 'Landmark',
        labelKey: 'settings.connections',
        href: '/banks',
      },
    ],
  },
  {
    key: 'ai',
    titleKey: 'settings.ai',
    hintKey: 'settings.apiKeysHint',
    rows: [
      {
        key: 'aiKey',
        icon: 'Bot',
        labelKey: 'settings.ai',
        href: '/ai',
      },
      {
        key: 'apiKeys',
        icon: 'KeyRound',
        labelKey: 'settings.apiKeys',
        href: '/api-keys',
      },
    ],
  },
  {
    key: 'about',
    titleKey: 'settings.about',
    rows: [
      {
        key: 'version',
        icon: 'Info',
        labelKey: 'settings.version',
        value: version,
      },
    ],
  },
];
