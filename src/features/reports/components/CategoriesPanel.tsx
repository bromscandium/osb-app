import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { EmptyState } from '@/components/states/EmptyState';
import type { CategorySection } from '@/features/calendar/domain/by-category';
import { AmountBar } from './AmountBar';
import { CategoryRing } from './CategoryRing';
import { shareOf, widestOf } from '../domain/panels';

const RING_SLICES = 8;

export type CategoryKind = 'expense' | 'income';

interface Props {
  sections: readonly CategorySection[];
  kind: CategoryKind;
  onKindChange: (kind: CategoryKind) => void;
  baseCurrency: string;
  locale: string;
  onCategory: (categoryId: string, kind: CategoryKind) => void;
}

export const CategoriesPanel = ({
  sections,
  kind,
  onKindChange,
  baseCurrency,
  locale,
  onCategory,
}: Props) => {
  const { t } = useTranslation();

  const entries = sections.find((section) => section.key === kind)?.data ?? [];
  const widest = widestOf(entries);

  return (
    <Stack className="flex-1">
      <Segmented
        value={kind}
        onChange={onKindChange}
        options={[
          { value: 'expense' as const, label: t('transactions.type.expense') },
          { value: 'income' as const, label: t('transactions.type.income') },
        ]}
      />

      {entries.length === 0 ? (
        <View className="flex-1">
          <EmptyState
            icon="ChartPie"
            title={t('reports.empty')}
            hint={t('reports.emptyHint')}
          />
        </View>
      ) : (
        <Section title={t('reports.spendingByCategory')}>
          <View className="items-center py-2">
            <CategoryRing
              data={entries.slice(0, RING_SLICES).map((entry) => ({
                name: entry.name,
                color: entry.color,
                total: Number(entry.total),
              }))}
            />
          </View>

          {entries.map((entry) => (
            <AmountBar
              key={entry.key}
              name={entry.name}
              icon={entry.icon}
              color={entry.color}
              amount={entry.total}
              share={shareOf(entry, widest)}
              currency={baseCurrency}
              locale={locale}
              onPress={() => onCategory(entry.key, kind)}
            />
          ))}
        </Section>
      )}
    </Stack>
  );
};
