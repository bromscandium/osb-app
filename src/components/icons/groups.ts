import type { TranslationKey } from '@/lib/i18n/keys';

import { CURRENCY_ICON_NAMES } from './currency/marks';
import type { IconName } from './names';

export interface IconGroup {
  id: string;
  labelKey: TranslationKey;
  icons: readonly IconName[];
}

export const ICON_GROUPS: readonly IconGroup[] = [
  {
    id: 'money',
    labelKey: 'icons.money',
    icons: [
      'Wallet',
      'Banknote',
      'Coins',
      'CreditCard',
      'PiggyBank',
      'Vault',
      'Landmark',
      'HandCoins',
      'Receipt',
      'TrendingUp',
      'Target',
      'ChartPie',
      'Scale',
      'DollarSign',
      'Euro',
      'PoundSterling',
      'JapaneseYen',
      'IndianRupee',
      'SwissFranc',
      'TurkishLira',
      'RussianRuble',
      'PhilippinePeso',
      'SaudiRiyal',
      'Bitcoin',
    ],
  },
  {
    id: 'living',
    labelKey: 'icons.living',
    icons: [
      'House',
      'UtensilsCrossed',
      'ShoppingCart',
      'ShoppingBag',
      'Shirt',
      'Pill',
      'HeartPulse',
      'Cross',
      'Baby',
      'PawPrint',
      'Gift',
      'GraduationCap',
      'Dumbbell',
      'Music',
      'Clapperboard',
      'Gamepad2',
      'Sparkles',
      'Wrench',
      'Zap',
      'Wifi',
      'Phone',
      'Smartphone',
      'Briefcase',
      'Users',
    ],
  },
  {
    id: 'travel',
    labelKey: 'icons.travel',
    icons: ['Car', 'Bus', 'Train', 'Plane', 'Fuel', 'Globe', 'Bell'],
  },
  {
    id: 'brands',
    labelKey: 'icons.brands',
    icons: [
      'Monobank',
      'Binance',
      'Coinbase',
      'Revolut',
      'Wise',
      'N26',
      'PayPal',
      'GoogleDrive',
      'Dropbox',
      'OneDrive',
    ],
  },
  {
    id: 'currency',
    labelKey: 'icons.currency',
    icons: CURRENCY_ICON_NAMES,
  },
  {
    id: 'things',
    labelKey: 'icons.things',
    icons: [
      'Shapes',
      'Tags',
      'BookOpen',
      'FileText',
      'Paperclip',
      'CalendarDays',
      'Repeat',
      'Archive',
      'ArchiveRestore',
      'DatabaseBackup',
      'Cloud',
      'Lock',
      'KeyRound',
      'Fingerprint',
      'ShieldCheck',
      'Palette',
      'Settings',
      'SlidersHorizontal',
      'LayoutDashboard',
      'Bot',
      'Mic',
      'Info',
      'ArrowLeftRight',
      'ArrowDownLeft',
      'ArrowUpRight',
    ],
  },
];

export const groupedIcons = (
  options: readonly IconName[],
): readonly IconGroup[] =>
  ICON_GROUPS.map((group) => ({
    ...group,
    icons: group.icons.filter((name) => options.includes(name)),
  })).filter((group) => group.icons.length > 0);

export const ungrouped = (
  options: readonly IconName[],
): readonly IconName[] => {
  const held = new Set(ICON_GROUPS.flatMap((group) => [...group.icons]));

  return options.filter((name) => !held.has(name));
};
