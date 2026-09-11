import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Press } from '@/components/ui/Press';
import { useBottomSpace } from '@/components/navigation/BottomSpace';
import { useTheme } from '@/lib/theme';

const SIZE = 56;

interface Props {
  label: string;
  icon?: IconName;
  onPress: () => void;
}

export const Fab = ({ label, icon = 'Plus', onPress }: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const space = useBottomSpace();

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 items-end px-4"
      style={{ paddingBottom: (space ?? 0) + insets.bottom + 12 }}
    >
      <Press
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={{
          width: SIZE,
          height: SIZE,
          borderRadius: SIZE / 2,
          backgroundColor: theme.primary,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000000',
          shadowOpacity: 0.3,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 10,
        }}
      >
        <Icon name={icon} size={26} color="#FFFFFF" strokeWidth={2.2} />
      </Press>
    </View>
  );
};
