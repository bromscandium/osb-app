import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/icon';
import type { IconName } from '@/components/icons/names';
import { useTheme } from '@/lib/theme';

interface Props {
  icon: IconName;
  label: string;
  onPress: () => void;
}

const SIZE = 60;

export const CustomFab = ({ icon, label, onPress }: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: '#00000022' }}
      className="absolute right-4 items-center justify-center rounded-xl active:opacity-90"
      style={{
        bottom: insets.bottom + 16,
        width: SIZE,
        height: SIZE,
        backgroundColor: theme.primary,
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 },
      }}
    >
      <Icon name={icon} size={30} color={theme.background} strokeWidth={2.2} />
    </Pressable>
  );
};
