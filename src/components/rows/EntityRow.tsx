import { Pressable, View } from 'react-native';

import { EntityBadge } from '@/components/rows/EntityBadge';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';

interface Props {
  name: string;
  subtitle?: string | null;
  trailing?: string;
  icon?: string | null;
  color?: string | null;
  fallback: IconName;
  onPress: () => void;
}

export const EntityRow = ({
  name,
  subtitle,
  trailing,
  icon = null,
  color = null,
  fallback,
  onPress,
}: Props) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={name}
    onPress={onPress}
    className={`flex-row items-center border-b border-border py-3 active:opacity-70 ${LAYOUT.inlineGap}`}
  >
    <EntityBadge
      name={name}
      icon={icon}
      color={color}
      fallback={fallback}
      size={30}
    />

    <View className="flex-1">
      <Text numberOfLines={1}>{name}</Text>
      {subtitle ? (
        <Text variant="caption" numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </View>

    {trailing ? <Text variant="caption">{trailing}</Text> : null}
  </Pressable>
);
