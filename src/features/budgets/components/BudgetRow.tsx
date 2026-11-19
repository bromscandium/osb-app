import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { PairBadge, type BadgeSide } from '@/components/rows/PairBadge';
import { Text } from '@/components/ui/Text';
import { formatMoney, microsFromRaw, type Micros } from '@/lib/money';
import { LAYOUT } from '@/config/spacing';
import { budgetProgress, remainingAmount } from '../domain/window';

interface Props {
  name: string;
  icon: string | null;
  color: string | null;
  amount: Micros;
  spent: Micros;
  currency: string;
  locale: string;
  daysLeft: number;
  period: string;
  account: BadgeSide;
  onPress: () => void;
}

export const BudgetRow = ({
  name,
  icon,
  color,
  amount,
  spent,
  currency,
  locale,
  daysLeft,
  period,
  account,
  onPress,
}: Props) => {
  const { t } = useTranslation();

  const progress = budgetProgress(spent, amount);
  const left = microsFromRaw(remainingAmount(spent, amount));
  const over = progress > 1;

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={onPress}
      className="py-3 active:opacity-70"
    >
      <View className={`flex-row items-center ${LAYOUT.inlineGap}`}>
        <PairBadge
          from={{ name, icon, color }}
          to={account}
          fallback="Target"
        />

        <View className="flex-1">
          <Text variant="label">{name}</Text>
          <Text variant="caption">
            {`${period} · ${t('budgets.daysLeft', { count: daysLeft })}`}
          </Text>
        </View>

        <View className="items-end">
          <Text tone={over ? 'expense' : 'income'}>
            {formatMoney(microsFromRaw(Math.abs(left)), currency, { locale })}
          </Text>
          <Text variant="caption">
            {over ? t('budgets.overLimit') : t('budgets.leftToSpend')}
          </Text>
        </View>
      </View>
    </Press>
  );
};
