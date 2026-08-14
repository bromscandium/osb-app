import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { formatMoney, microsFromRaw, type Micros } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { WorthLine } from './WorthLine';

export interface WorthPoint {
  month: string;
  total: Micros;
}

interface Props {
  worth: readonly WorthPoint[];
  width: number;
  baseCurrency: string;
  locale: string;
  onBucket: (bucket: string) => void;
}

export const WorthPanel = ({
  worth,
  width,
  baseCurrency,
  locale,
  onBucket,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  if (worth.length === 0)
    return (
      <EmptyState
        icon="TrendingUp"
        title={t('reports.empty')}
        hint={t('reports.emptyHint')}
      />
    );

  return (
    <Stack>
      <Section title={t('reports.netWorthOverTime')}>
        <WorthLine
          width={width}
          values={worth.map((point) => Number(point.total))}
        />

        {worth.map((point) => (
          <Pressable
            key={point.month}
            accessibilityRole="button"
            onPress={() => onBucket(point.month)}
            className="flex-row items-center justify-between gap-3 border-b border-border py-2 active:opacity-70"
          >
            <Text className="flex-1">{point.month}</Text>
            <Text tone={balanceTone(point.total)}>
              {formatMoney(microsFromRaw(Number(point.total)), baseCurrency, {
                locale,
              })}
            </Text>
            <Icon name="ChevronRight" color={theme.mutedForeground} size={16} />
          </Pressable>
        ))}
      </Section>
    </Stack>
  );
};
