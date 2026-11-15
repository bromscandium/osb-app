import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SquareButton } from '@/components/ui/SquareButton';
import { Text } from '@/components/ui/Text';
import type { BalanceTone } from '@/features/accounts/domain/balance-tone';
import { addMonths, monthTitle } from '@/features/calendar/domain/month';

interface Props {
  month: Date;
  locale: string;
  subtitle?: string;
  subtitleTone?: BalanceTone;
  onMonthChange: (month: Date) => void;
}

export const MonthPicker = ({
  month,
  locale,
  subtitle,
  subtitleTone,
  onMonthChange,
}: Props) => {
  const { t } = useTranslation();
  const title = useMemo(() => monthTitle(month, locale), [month, locale]);

  return (
    <View className="flex-row items-center gap-2">
      <SquareButton
        icon="ChevronLeft"
        label={t('reports.previousPeriod')}
        side={40}
        round
        onPress={() => onMonthChange(addMonths(month, -1))}
      />

      <View className="min-h-12 flex-1 items-center justify-center rounded-full border border-border px-3">
        <Text variant="label" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" numberOfLines={1} tone={subtitleTone}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <SquareButton
        icon="ChevronRight"
        label={t('reports.nextPeriod')}
        side={40}
        round
        onPress={() => onMonthChange(addMonths(month, 1))}
      />
    </View>
  );
};
