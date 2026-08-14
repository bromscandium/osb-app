import type { TranslationKey } from '@/lib/i18n/keys';

export const reportTabs = ['overview', 'categories', 'flow', 'worth'] as const;

export type ReportTab = (typeof reportTabs)[number];

export interface ReportTabEntry {
  key: ReportTab;
  titleKey: TranslationKey;
  icon: string;
}

export const reportTabList: ReportTabEntry[] = [
  { key: 'overview', titleKey: 'reports.tabOverview', icon: 'LayoutDashboard' },
  { key: 'categories', titleKey: 'reports.tabCategories', icon: 'ChartPie' },
  { key: 'flow', titleKey: 'reports.tabFlow', icon: 'ArrowLeftRight' },
  { key: 'worth', titleKey: 'reports.tabWorth', icon: 'TrendingUp' },
];

export const showsGrain = (tab: ReportTab): boolean =>
  tab === 'flow' || tab === 'worth';
