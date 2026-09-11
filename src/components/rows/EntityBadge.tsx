import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { asIconName, type IconName } from '@/components/icons/names';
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

export const EntityBadge = ({
  name,
  icon,
  color,
  fallback,
  size = 36,
}: Props) => {
  const resolved = isEntityColor(color) ? color : colorForName(name);

  return (
    <View
      className="items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: `${resolved}33`,
      }}
    >
      <Icon
        name={asIconName(icon) ?? fallback}
        size={size * 0.5}
        color={resolved}
        strokeWidth={1.9}
      />
    </View>
  );
};
