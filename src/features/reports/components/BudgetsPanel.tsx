import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { EmptyState } from '@/components/states/EmptyState';
import { BudgetRow } from '@/features/budgets/components/BudgetRow';
import { accountSide, periodKey } from '@/features/budgets/domain/account-side';
import type { BudgetLine } from '../domain/budget-report';

interface Props {
  lines: readonly BudgetLine[];
  days: number;
  baseCurrency: string;
  locale: string;
  onLine: (line: BudgetLine) => void;
}

export const BudgetsPanel = ({
  lines,
  days,
  baseCurrency,
  locale,
  onLine,
}: Props) => {
  const { t } = useTranslation();

  if (lines.length === 0)
    return (
      <View className="flex-1">
        <EmptyState
          icon="Target"
          title={t('budgets.empty')}
          hint={t('budgets.emptyHint')}
        />
      </View>
    );

  return (
    <Stack className="flex-1">
      <Section title={t('tabs.budgets')}>
        {lines.map((line) => (
          <BudgetRow
            key={line.id}
            name={line.name}
            icon={line.icon}
            color={line.color}
            amount={line.limit}
            spent={line.spent}
            currency={baseCurrency}
            locale={locale}
            daysLeft={days}
            period={t(periodKey(line.period, line.endsOn))}
            account={accountSide(line, t('budgets.allAccounts'))}
            onPress={() => onLine(line)}
          />
        ))}
      </Section>
    </Stack>
  );
};
