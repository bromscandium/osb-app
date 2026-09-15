import type { TranslationKey } from '@/lib/i18n/keys';

export const reportTabs = [
  'overview',
  'categories',
  'items',
  'purchases',
  'tags',
  'budgets',
  'flow',
  'worth',
] as const;

export type ReportTab = (typeof reportTabs)[number];

export interface ReportTabEntry {
  key: ReportTab;
  titleKey: TranslationKey;
  icon: string;
}

export const reportTabList: ReportTabEntry[] = [
  { key: 'overview', titleKey: 'reports.tabOverview', icon: 'LayoutDashboard' },
  { key: 'categories', titleKey: 'reports.tabCategories', icon: 'ChartPie' },
  { key: 'items', titleKey: 'reports.tabItems', icon: 'ShoppingBag' },
  { key: 'purchases', titleKey: 'reports.tabLists', icon: 'Receipt' },
  { key: 'tags', titleKey: 'settings.tags', icon: 'Tags' },
  { key: 'budgets', titleKey: 'tabs.budgets', icon: 'Target' },
  { key: 'flow', titleKey: 'reports.tabFlow', icon: 'ArrowLeftRight' },
  { key: 'worth', titleKey: 'reports.tabWorth', icon: 'TrendingUp' },
];

export const showsGrain = (tab: ReportTab): boolean =>
  tab === 'flow' || tab === 'worth';

export const isReportTab = (name: string): name is ReportTab =>
  (reportTabs as readonly string[]).includes(name);

export const orderedTabs = (held: readonly string[]): ReportTab[] => {
  const kept = held.filter(isReportTab);

  return [...kept, ...reportTabs.filter((tab) => !kept.includes(tab))];
};
