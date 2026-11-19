import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { EntityBadge } from '@/components/rows/EntityBadge';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { logRow } from '@/lib/log/ui';

interface Props {
  name: string;
  subtitle?: string | null;
  trailing?: string;
  icon?: string | null;
  color?: string | null;
  fallback: IconName;
  leading?: React.ReactNode;
  onPress?: () => void;
  list?: string;
  index?: number;
}

export const EntityRow = ({
  name,
  subtitle,
  trailing,
  icon = null,
  color = null,
  fallback,
  leading,
  onPress,
  list = 'entities',
  index = -1,
}: Props) => (
  <Press
    accessibilityRole={onPress ? 'button' : undefined}
    accessibilityLabel={name}
    disabled={!onPress}
    onPress={
      onPress
        ? () => {
            logRow(list, index);
            onPress();
          }
        : undefined
    }
    className={`flex-row items-center border-b border-border py-3 active:opacity-70 ${LAYOUT.inlineGap}`}
  >
    {leading ?? (
      <EntityBadge
        name={name}
        icon={icon}
        color={color}
        fallback={fallback}
        size={30}
      />
    )}

    <View className="flex-1">
      <Text numberOfLines={1}>{name}</Text>
      {subtitle ? (
        <Text variant="caption" numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </View>

    {trailing ? <Text variant="caption">{trailing}</Text> : null}
  </Press>
);
