import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { EntityBadge } from '@/components/rows/EntityBadge';
import { Text } from '@/components/ui/Text';
import { formatMoney, microsFromRaw, type Micros } from '@/lib/money';
import { LAYOUT } from '@/config/spacing';
import { useTheme } from '@/lib/theme';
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
  accountName?: string | null;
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
  accountName,
  onPress,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const progress = budgetProgress(spent, amount);
  const left = microsFromRaw(remainingAmount(spent, amount));
  const over = progress > 1;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={onPress}
      className="border-b border-border py-3 active:opacity-70"
    >
      <View className={`flex-row items-center ${LAYOUT.inlineGap}`}>
        <EntityBadge
          name={name}
          icon={icon}
          color={color}
          fallback="Target"
          size={32}
        />

        <View className="flex-1">
          <Text variant="label">{name}</Text>
          <Text variant="caption">
            {[accountName, t('budgets.daysLeft', { count: daysLeft })]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>

        <View className="items-end">
          <Text tone={over ? 'expense' : 'default'}>
            {formatMoney(left, currency, { locale })}
          </Text>
          <Text variant="caption">
            {formatMoney(amount, currency, { locale })}
          </Text>
        </View>
      </View>

      <View
        className="mt-3 h-2 overflow-hidden rounded-full"
        style={{ backgroundColor: theme.muted }}
      >
        <View
          style={{
            width: `${Math.min(100, progress * 100)}%`,
            height: '100%',
            backgroundColor: over ? theme.expense : theme.primary,
          }}
        />
      </View>
    </Pressable>
  );
};
