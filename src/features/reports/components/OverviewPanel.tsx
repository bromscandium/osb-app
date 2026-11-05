import { useTranslation } from 'react-i18next';

import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { AmountBar } from './AmountBar';
import type { Highlights, NamedTotal } from '../domain/highlights';
import { shareOf, widestOf } from '../domain/panels';
import { formatUnsigned, microsFromRaw } from '@/lib/money';

interface Props {
  highlights: Highlights;
  baseCurrency: string;
  locale: string;
  onCategory: (entry: NamedTotal) => void;
  onExpense: (entry: NamedTotal) => void;
}

export const OverviewPanel = ({
  highlights,
  baseCurrency,
  locale,
  onCategory,
  onExpense,
}: Props) => {
  const { t } = useTranslation();
  const change = Number(highlights.change);

  return (
    <Stack>
      <Card>
        <Text variant="label" tone="muted">
          {t('reports.spentThisPeriod')}
        </Text>
        <Text variant="title">
          {formatUnsigned(highlights.spent, baseCurrency, { locale })}
        </Text>
        <Text variant="caption">
          {highlights.ratio === null
            ? t('reports.nothingBefore')
            : t(
                change < 0
                  ? 'reports.moreThanBefore'
                  : 'reports.lessThanBefore',
                {
                  amount: formatUnsigned(
                    microsFromRaw(Math.abs(change)),
                    baseCurrency,
                    { locale },
                  ),
                },
              )}
        </Text>
      </Card>

      {highlights.categories.length > 0 ? (
        <Section title={t('reports.topCategories')}>
          {highlights.categories.map((entry) => (
            <AmountBar
              key={entry.key}
              name={entry.name}
              icon={entry.icon}
              color={entry.color}
              amount={entry.total}
              share={shareOf(entry, widestOf(highlights.categories))}
              currency={baseCurrency}
              locale={locale}
              onPress={() => onCategory(entry)}
            />
          ))}
        </Section>
      ) : null}

      {highlights.expenses.length > 0 ? (
        <Section title={t('reports.topExpenses')}>
          {highlights.expenses.map((entry) => (
            <AmountBar
              key={entry.key}
              name={entry.name}
              icon={entry.icon}
              color={entry.color}
              amount={entry.total}
              share={shareOf(entry, widestOf(highlights.expenses))}
              currency={baseCurrency}
              locale={locale}
              onPress={() => onExpense(entry)}
            />
          ))}
        </Section>
      ) : null}
    </Stack>
  );
};
