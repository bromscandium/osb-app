import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { formatMoney, microsFromRaw } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import type { MonthFlow } from '../domain/cash-flow';
import { MonthBars } from './MonthBars';

interface Props {
  flow: readonly MonthFlow[];
  width: number;
  baseCurrency: string;
  locale: string;
  onBucket: (bucket: string) => void;
}

export const FlowPanel = ({
  flow,
  width,
  baseCurrency,
  locale,
  onBucket,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const money = (amount: number) =>
    formatMoney(microsFromRaw(amount), baseCurrency, { locale });

  if (flow.length === 0)
    return (
      <EmptyState
        icon="ArrowLeftRight"
        title={t('reports.empty')}
        hint={t('reports.emptyHint')}
      />
    );

  return (
    <Stack>
      <Section title={t('reports.cashFlow')}>
        <MonthBars
          width={width}
          labels={flow.map((bucket) => bucket.month.slice(5))}
          earned={flow.map((bucket) => Number(bucket.earned))}
          spent={flow.map((bucket) => Number(bucket.spent))}
        />

        {flow.map((bucket) => (
          <Pressable
            key={bucket.month}
            accessibilityRole="button"
            onPress={() => onBucket(bucket.month)}
            className="flex-row items-center gap-3 border-b border-border py-2 active:opacity-70"
          >
            <Text className="flex-1">{bucket.month}</Text>
            <Text variant="caption" tone="income">
              {money(Number(bucket.earned))}
            </Text>
            <Text variant="caption" tone="expense">
              {money(Number(bucket.spent))}
            </Text>
            <Text tone={balanceTone(bucket.net)}>
              {money(Number(bucket.net))}
            </Text>
            <Icon name="ChevronRight" color={theme.mutedForeground} size={16} />
          </Pressable>
        ))}
      </Section>

      <View />
    </Stack>
  );
};
