import { Pressable, View } from 'react-native';

import type { IconName } from '@/components/icons/names';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { Switch } from '@/components/ui/Switch';
import { Text } from '@/components/ui/Text';

interface Props {
  name: string;
  icon: IconName | null;
  color: string | null;
  size?: number;
  value: boolean;
  onChange: (value: boolean) => void;
}

export const WalletRow = ({
  name,
  icon,
  color,
  size = 26,
  value,
  onChange,
}: Props) => (
  <Pressable
    accessibilityRole="switch"
    accessibilityLabel={name}
    accessibilityState={{ checked: value }}
    onPress={() => onChange(!value)}
    className="flex-row items-center gap-3 py-3 active:opacity-70"
  >
    <EntityBadge
      name={name}
      icon={icon}
      color={color}
      fallback="Wallet"
      size={size}
    />

    <View className="flex-1">
      <Text numberOfLines={1}>{name}</Text>
    </View>

    <View pointerEvents="none">
      <Switch value={value} onValueChange={onChange} />
    </View>
  </Pressable>
);
