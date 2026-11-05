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
  'fees',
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
  { key: 'fees', titleKey: 'reports.tabFees', icon: 'Percent' },
];

export const showsGrain = (tab: ReportTab): boolean =>
  tab === 'flow' || tab === 'worth';

export const isReportTab = (name: string): name is ReportTab =>
  (reportTabs as readonly string[]).includes(name);

export const orderedTabs = (held: readonly string[]): ReportTab[] => {
  const kept = [...new Set(held.filter(isReportTab))];

  return [...kept, ...reportTabs.filter((tab) => !kept.includes(tab))];
};

export const hiddenTabs = (held: readonly string[]): ReportTab[] => {
  const hidden = [...new Set(held.filter(isReportTab))];

  return hidden.length >= reportTabs.length ? hidden.slice(1) : hidden;
};

export const shownTabs = (
  order: readonly ReportTab[],
  hidden: readonly ReportTab[],
): ReportTab[] => order.filter((tab) => !hidden.includes(tab));

export interface ReportPanels {
  order: ReportTab[];
  hidden: ReportTab[];
}

export const panelsFromShown = (
  shown: readonly string[],
  order: readonly ReportTab[],
): ReportPanels => {
  const kept = orderedTabs(shown).slice(
    0,
    new Set(shown.filter(isReportTab)).size,
  );
  const visible = kept.length > 0 ? kept : order.slice(0, 1);

  return {
    order: [...visible, ...order.filter((tab) => !visible.includes(tab))],
    hidden: order.filter((tab) => !visible.includes(tab)),
  };
};
