import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import {
  directionOf,
  directionOfTotal,
  type DirectionTone,
} from '@/features/transactions/domain/direction';
import type { TransactionType } from '@/lib/db/schema/transactions';
import { formatUnsigned, type Micros } from '@/lib/money';
import { useTheme, type Palette } from '@/lib/theme';

interface Props {
  type?: TransactionType;
  draft?: boolean;
  amount: Micros;
  currency: string;
  locale: string;
  size?: number;
}

const TONE_COLORS: Record<DirectionTone, keyof Palette> = {
  expense: 'expense',
  income: 'income',
  transfer: 'transfer',
  muted: 'mutedForeground',
};

export const TransactionAmount = ({
  type,
  draft = false,
  amount,
  currency,
  locale,
  size = 14,
}: Props) => {
  const palette = useTheme();
  const { icon, tone } = type
    ? directionOf(type, amount)
    : directionOfTotal(amount);

  return (
    <View className="flex-row items-center gap-1">
      <Icon
        name={icon}
        size={size}
        color={palette[TONE_COLORS[draft ? 'muted' : tone]]}
        strokeWidth={2.4}
      />
      <Text tone={tone}>{formatUnsigned(amount, currency, { locale })}</Text>
    </View>
  );
};
