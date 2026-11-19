import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Icon } from '@/components/icons/Icon';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { formatMoney, microsFromRaw } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import type { MonthFlow } from '../domain/cash-flow';
import type { Flow } from '@/features/accounts/domain/cash-flow';
import { MonthBars } from './MonthBars';

const WalletFlow = ({
  moved,
  money,
}: {
  moved: Flow;
  money: (amount: number) => string;
}) => {
  const { t } = useTranslation();

  return (
    <Section title={t('cashFlow.title')}>
      <View className="flex-row items-center justify-between">
        <Text variant="caption">{t('cashFlow.incoming')}</Text>
        <Text tone="income">{money(Number(moved.incoming))}</Text>
      </View>
      <View className="flex-row items-center justify-between">
        <Text variant="caption">{t('cashFlow.outgoing')}</Text>
        <Text tone="expense">{money(-Number(moved.outgoing))}</Text>
      </View>
      <View className="flex-row items-center justify-between">
        <Text variant="label">{t('cashFlow.net')}</Text>
        <Text variant="label" tone={balanceTone(moved.net)}>
          {money(Number(moved.net))}
        </Text>
      </View>
    </Section>
  );
};

interface Props {
  flow: readonly MonthFlow[];
  width: number;
  baseCurrency: string;
  locale: string;
  onBucket: (bucket: string) => void;
  moved: Flow | null;
}

export const FlowPanel = ({
  flow,
  width,
  baseCurrency,
  locale,
  onBucket,
  moved,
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
          earned={flow.map((bucket) => Number(bucket.earned))}
          spent={flow.map((bucket) => Number(bucket.spent))}
        />

        {flow.map((bucket) => (
          <Press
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
          </Press>
        ))}
      </Section>

      {moved ? <WalletFlow moved={moved} money={money} /> : null}
    </Stack>
  );
};
