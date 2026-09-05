import { Pressable } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { useTheme } from '@/lib/theme';

const TINT = '26';

interface Props {
  icon: IconName;
  label: string;
  tone?: string;
  size?: number;
  plain?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export const IconButton = ({
  icon,
  label,
  tone,
  size = 20,
  plain = false,
  selected,
  disabled = false,
  onPress,
}: Props) => {
  const theme = useTheme();
  const colour = tone ?? theme.foreground;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={plain ? undefined : { backgroundColor: `${colour}${TINT}` }}
      className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
    >
      <Icon name={icon} size={size} color={colour} />
    </Pressable>
  );
};
