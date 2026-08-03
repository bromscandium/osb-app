import type { Href } from 'expo-router';
import {
  Bot,
  DatabaseBackup,
  FileUp,
  Globe,
  Info,
  Landmark,
  type LucideIcon,
  Palette,
  ShieldCheck,
  Shapes,
  Tags,
} from 'lucide-react-native';

import type { TranslationKey } from '@/lib/i18n/keys';

export interface SettingsRow {
  key: string;
  icon: LucideIcon;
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
        icon: Globe,
        labelKey: 'settings.language',
        href: '/settings/language',
      },
      {
        key: 'appearance',
        icon: Palette,
        labelKey: 'settings.appearance',
        href: '/settings/appearance',
      },
    ],
  },
  {
    key: 'organisation',
    titleKey: 'settings.organisation',
    rows: [
      {
        key: 'categories',
        icon: Shapes,
        labelKey: 'settings.categories',
        href: '/settings/categories',
      },
      {
        key: 'tags',
        icon: Tags,
        labelKey: 'settings.tags',
        href: '/settings/tags',
      },
    ],
  },
  {
    key: 'security',
    titleKey: 'settings.security',
    rows: [
      {
        key: 'lock',
        icon: ShieldCheck,
        labelKey: 'settings.appLock',
        href: '/settings/security',
      },
    ],
  },
  {
    key: 'data',
    titleKey: 'settings.data',
    rows: [
      {
        key: 'backup',
        icon: DatabaseBackup,
        labelKey: 'settings.backup',
        href: '/settings/backup',
      },
      {
        key: 'importExport',
        icon: FileUp,
        labelKey: 'settings.importExport',
        href: '/settings/import-export',
      },
      {
        key: 'connections',
        icon: Landmark,
        labelKey: 'settings.connections',
        href: '/settings/connections',
      },
    ],
  },
  {
    key: 'ai',
    titleKey: 'settings.ai',
    hintKey: 'settings.aiKeyHint',
    rows: [
      {
        key: 'aiKey',
        icon: Bot,
        labelKey: 'settings.aiKey',
        href: '/settings/ai',
      },
    ],
  },
  {
    key: 'about',
    titleKey: 'settings.about',
    rows: [
      {
        key: 'version',
        icon: Info,
        labelKey: 'settings.version',
        value: version,
      },
    ],
  },
];
