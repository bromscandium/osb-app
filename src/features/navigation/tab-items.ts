import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface TabEntry {
  name: string;
  labelKey: TranslationKey;
  icon: IconName;
}

export const TAB_ENTRIES: TabEntry[] = [
  { name: 'index', labelKey: 'tabs.transactions', icon: 'Receipt' },
  { name: 'accounts', labelKey: 'tabs.accounts', icon: 'Wallet' },
  { name: 'budgets', labelKey: 'tabs.budgets', icon: 'Target' },
  { name: 'reports', labelKey: 'tabs.reports', icon: 'ChartPie' },
  { name: 'settings', labelKey: 'tabs.settings', icon: 'Settings' },
];
