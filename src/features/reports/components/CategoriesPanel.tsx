import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { EmptyState } from '@/components/states/EmptyState';
import type { CategorySection } from '@/features/calendar/domain/by-category';
import { AmountBar } from './AmountBar';
import { CategoryStack } from './CategoryStack';
import { shareOf, widestOf } from '../domain/panels';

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
  const [chosen, setChosen] = useState<string[]>([]);

  const entries = sections.find((section) => section.key === kind)?.data ?? [];

  const shown =
    chosen.length === 0
      ? entries
      : entries.filter((entry) => chosen.includes(entry.key));

  const tallest = widestOf(shown);

  return (
    <Stack className="flex-1">
      <Segmented
        value={kind}
        onChange={(next) => {
          setChosen([]);
          onKindChange(next);
        }}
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
          <View className="pb-2">
            <CategoryStack
              data={entries.map((entry) => ({
                key: entry.key,
                name: entry.name,
                color: entry.color,
                total: Number(entry.total),
              }))}
              chosen={chosen}
              onPick={(key) =>
                setChosen((held) =>
                  held.includes(key)
                    ? held.filter((one) => one !== key)
                    : [...held, key],
                )
              }
            />
          </View>

          {shown.map((entry) => (
            <AmountBar
              key={entry.key}
              name={entry.name}
              icon={entry.icon}
              color={entry.color}
              amount={entry.total}
              share={shareOf(entry, tallest)}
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
