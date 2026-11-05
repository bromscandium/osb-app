import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import { formatUnsigned } from '@/lib/money';
import type { FeeReport } from '../domain/fees';
import { AmountBar } from './AmountBar';
import { shareOf, widestOf } from '../domain/panels';

interface Props {
  report: FeeReport;
  baseCurrency: string;
  locale: string;
  onAccount: (accountId: string) => void;
}

const ICON = 'Percent';

export const FeesPanel = ({
  report,
  baseCurrency,
  locale,
  onAccount,
}: Props) => {
  const { t } = useTranslation();

  if (report.byAccount.length === 0)
    return (
      <View className="flex-1">
        <EmptyState
          icon={ICON}
          title={t('reports.empty')}
          hint={t('reports.emptyHint')}
        />
      </View>
    );

  const widestAccount = widestOf(report.byAccount);
  const widestType = widestOf(report.byType);

  return (
    <Stack className="flex-1">
      <Card>
        <Text variant="label" tone="muted">
          {t('reports.feesTotal')}
        </Text>
        <Text variant="title">
          {formatUnsigned(report.total, baseCurrency, { locale })}
        </Text>
      </Card>

      <Section title={t('reports.feesByAccount')}>
        {report.byAccount.map((entry) => (
          <AmountBar
            key={entry.key}
            name={entry.name}
            icon={ICON}
            color={null}
            amount={entry.total}
            share={shareOf(entry, widestAccount)}
            currency={baseCurrency}
            locale={locale}
            trailing={t('tags.usage', { count: entry.count })}
            onPress={() => onAccount(entry.key)}
          />
        ))}
      </Section>

      <Section title={t('reports.feesByType')}>
        {report.byType.map((entry) => (
          <AmountBar
            key={entry.key}
            name={t(entry.titleKey)}
            icon={ICON}
            color={null}
            amount={entry.total}
            share={shareOf(entry, widestType)}
            currency={baseCurrency}
            locale={locale}
            trailing={t('tags.usage', { count: entry.count })}
          />
        ))}
      </Section>
    </Stack>
  );
};
