import { Pressable, View } from 'react-native';

import { EntityBadge } from '@/components/rows/EntityBadge';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';

const INDENT_PER_LEVEL = 18;

interface Props {
  name: string;
  subtitle?: string | null;
  trailing: string;
  icon: string | null;
  color: string | null;
  depth?: number;
  heading?: boolean;
  onPress: () => void;
}

export const CategoryTreeRow = ({
  name,
  subtitle,
  trailing,
  icon,
  color,
  depth = 0,
  heading = false,
  onPress,
}: Props) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={name}
    onPress={onPress}
    className={
      heading
        ? `flex-row items-center bg-background pb-2 pt-5 active:opacity-70 ${LAYOUT.inlineGap}`
        : 'border-b border-border py-3 active:opacity-70'
    }
  >
    <View
      className={`flex-row items-center ${LAYOUT.inlineGap}`}
      style={heading ? undefined : { paddingLeft: depth * INDENT_PER_LEVEL }}
    >
      <EntityBadge
        name={name}
        icon={icon}
        color={color}
        fallback="Shapes"
        size={heading ? 34 : 28}
      />

      <View className="flex-1">
        <Text variant={heading ? 'label' : undefined} numberOfLines={1}>
          {name}
        </Text>
        {subtitle ? (
          <Text variant="caption" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <Text variant="caption">{trailing}</Text>
    </View>
  </Pressable>
);
