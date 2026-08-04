import { View } from 'react-native';

import { Icon } from '@/components/icons/icon';
import { asIconName, type IconName } from '@/components/icons/names';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/entity-colors';

interface Props {
  name: string;
  icon: string | null;
  color: string | null;
  fallback: IconName;
  size?: number;
}

/**
 * One rendering for the icon-and-colour pair an account, category or tag
 * carries, so a row never has to decide what to do about a missing value.
 */
export const CustomEntityBadge = ({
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
        backgroundColor: `${resolved}26`,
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
