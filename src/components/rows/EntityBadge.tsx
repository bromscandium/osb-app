import { Image } from 'expo-image';
import { View } from 'react-native';

import { phoneIconReady, phoneIconUri } from '@/lib/phone-icons';

import { Icon } from '@/components/icons/Icon';
import { asIconName, type IconName } from '@/components/icons/names';
import { useUiScale } from '@/hooks/useSquare';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';

interface Props {
  name: string;
  icon: string | null;
  color: string | null;
  fallback: IconName;
  size?: number;
}

export const PHONE_RING = 2;

export const EntityBadge = ({
  name,
  icon,
  color,
  fallback,
  size: base = 36,
}: Props) => {
  const size = Math.round(base * useUiScale());
  const resolved = isEntityColor(color) ? color : colorForName(name);

  if (phoneIconReady(icon))
    return (
      <View style={{ width: size, height: size }}>
        <Image
          source={{ uri: phoneIconUri(icon ?? '') }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          accessibilityIgnoresInvertColors
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: size / 2,
            borderWidth: PHONE_RING,
            borderColor: resolved,
          }}
        />
      </View>
    );

  return (
    <View
      className="items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: `${resolved}D0`,
      }}
    >
      <Icon
        name={asIconName(icon) ?? fallback}
        size={base * 0.5}
        color="#FFFFFFE6"
        strokeWidth={2}
      />
    </View>
  );
};
