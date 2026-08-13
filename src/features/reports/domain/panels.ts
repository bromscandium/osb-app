import type { TranslationKey } from '@/lib/i18n/keys';
import type { CategorySection } from '@/features/calendar/domain/by-category';
import type { Highlights, NamedTotal } from './highlights';

export interface BarPanel {
  key: string;
  titleKey: TranslationKey;
  entries: NamedTotal[];
  divisor: number;
}

const widest = (entries: readonly NamedTotal[]): number =>
  Math.max(1, ...entries.map((entry) => Math.abs(Number(entry.total))));

const asTotals = (section: CategorySection | undefined): NamedTotal[] =>
  (section?.data ?? []).map((entry) => ({
    key: entry.key,
    name: entry.name,
    icon: entry.icon,
    color: entry.color,
    total: entry.total,
  }));

export const barPanels = (
  highlights: Highlights,
  categories: readonly CategorySection[],
): BarPanel[] =>
  [
    {
      key: 'topCategories',
      titleKey: 'reports.topCategories' as TranslationKey,
      entries: highlights.categories,
    },
    {
      key: 'topExpenses',
      titleKey: 'reports.topExpenses' as TranslationKey,
      entries: highlights.expenses,
    },
    {
      key: 'spendingByCategory',
      titleKey: 'reports.spendingByCategory' as TranslationKey,
      entries: asTotals(
        categories.find((section) => section.key === 'expense'),
      ),
    },
  ]
    .filter((panel) => panel.entries.length > 0)
    .map((panel) => ({ ...panel, divisor: widest(panel.entries) }));
