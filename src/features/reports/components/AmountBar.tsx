import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { asIconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Text } from '@/components/ui/Text';
import { balanceTone } from '@/features/accounts/domain/balance-tone';
import { formatUnsigned, type Micros } from '@/lib/money';
import { useTheme } from '@/lib/theme';

interface Props {
  name: string;
  icon: string | null;
  color: string | null;
  amount: Micros;
  share: number;
  currency: string;
  locale: string;
  trailing?: string;
  onPress?: () => void;
}

export const AmountBar = ({
  name,
  icon,
  color,
  amount,
  share,
  currency,
  locale,
  trailing,
  onPress,
}: Props) => {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="gap-1 py-2 active:opacity-70"
    >
      <View className="flex-row items-center gap-3">
        <EntityBadge
          name={name}
          icon={asIconName(icon)}
          color={color}
          fallback="Shapes"
          size={28}
        />

        <View className="flex-1">
          <Text numberOfLines={1}>{name}</Text>
          {trailing ? <Text variant="caption">{trailing}</Text> : null}
        </View>

        <Text tone={balanceTone(amount)}>
          {formatUnsigned(amount, currency, { locale })}
        </Text>

        {onPress ? (
          <Icon name="ChevronRight" color={theme.mutedForeground} size={16} />
        ) : null}
      </View>

      <View className="h-1.5 overflow-hidden rounded-full bg-muted">
        <View
          className="h-full rounded-full bg-primary"
          style={{ width: `${Math.max(2, Math.min(100, share * 100))}%` }}
        />
      </View>
    </Pressable>
  );
};
