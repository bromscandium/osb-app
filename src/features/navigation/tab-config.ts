import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface TabDefinition {
  name: string;
  labelKey: TranslationKey;
  icon: IconName;

  required?: boolean;
}

export const TAB_DEFINITIONS: TabDefinition[] = [
  {
    name: 'index',
    labelKey: 'tabs.transactions',
    icon: 'Receipt',
    required: true,
  },
  { name: 'accounts', labelKey: 'tabs.accounts', icon: 'Wallet' },
  { name: 'calendar', labelKey: 'tabs.calendar', icon: 'CalendarDays' },
  { name: 'budgets', labelKey: 'tabs.budgets', icon: 'Target' },
  { name: 'reports', labelKey: 'tabs.reports', icon: 'ChartPie' },
  { name: 'connections', labelKey: 'tabs.banks', icon: 'Landmark' },
];

export const DASHBOARD_TITLE_KEY: TranslationKey = 'tabs.dashboard';

export const ALL_TAB_NAMES = TAB_DEFINITIONS.map((tab) => tab.name);

export const DEFAULT_VISIBLE_TABS = [
  'index',
  'accounts',
  'calendar',
  'budgets',
];

export const MAX_VISIBLE_TABS = 5;
export const MIN_VISIBLE_TABS = 2;

export const tabTitleKey = (name: string): TranslationKey =>
  TAB_DEFINITIONS.find((tab) => tab.name === name)?.labelKey ??
  DASHBOARD_TITLE_KEY;

export const definitionFor = (name: string): TabDefinition | undefined =>
  TAB_DEFINITIONS.find((tab) => tab.name === name);

const requiredNames = TAB_DEFINITIONS.filter((tab) => tab.required).map(
  (tab) => tab.name,
);

export const normaliseTabConfig = (stored: readonly string[]): string[] => {
  const known = stored.filter(
    (name, index) =>
      ALL_TAB_NAMES.includes(name) && stored.indexOf(name) === index,
  );

  for (const name of requiredNames) {
    if (!known.includes(name)) known.unshift(name);
  }

  return known.slice(0, MAX_VISIBLE_TABS);
};

export const canHide = (name: string, visible: readonly string[]): boolean => {
  if (definitionFor(name)?.required) return false;
  return visible.length > MIN_VISIBLE_TABS;
};

export const canShow = (visible: readonly string[]): boolean =>
  visible.length < MAX_VISIBLE_TABS;

export const moveTab = (
  visible: readonly string[],
  name: string,
  delta: number,
): string[] => {
  const index = visible.indexOf(name);
  if (index === -1) return [...visible];

  const target = index + delta;
  if (target < 0 || target >= visible.length) return [...visible];

  const next = [...visible];
  const [moved] = next.splice(index, 1);
  if (moved !== undefined) next.splice(target, 0, moved);

  return next;
};

export const toggleTab = (
  visible: readonly string[],
  name: string,
): string[] => {
  if (visible.includes(name)) {
    return canHide(name, visible)
      ? visible.filter((tab) => tab !== name)
      : [...visible];
  }

  return canShow(visible) ? [...visible, name] : [...visible];
};
