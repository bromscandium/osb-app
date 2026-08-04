import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/icon';
import type { IconName } from '@/components/icons/names';
import { useBottomChrome } from '@/components/navigation/bottom-chrome';
import { useTheme } from '@/lib/theme';

interface Props {
  icon: IconName;
  label: string;
  bottomOffset?: number;
  onPress: () => void;
}

const SIZE = 60;

export const CustomFab = ({
  icon,
  label,
  bottomOffset = 0,
  onPress,
}: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const chrome = useBottomChrome();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: '#00000022' }}
      className="absolute right-4 items-center justify-center rounded-xl active:opacity-90"
      style={{
        bottom: insets.bottom + chrome + 12 + bottomOffset,
        width: SIZE,
        height: SIZE,
        backgroundColor: theme.primary,
      }}
    >
      <Icon name={icon} size={30} color={theme.background} strokeWidth={2.2} />
    </Pressable>
  );
};
