import Check from 'lucide-react-native/icons/check';
import { View } from 'react-native';

import { useTheme } from '@/lib/theme';
import { useUiScale } from '@/hooks/useSquare';

interface Props {
  checked: boolean;
  disabled?: boolean;
  size?: number;
}

export const Choice = ({
  checked,
  disabled = false,
  size: base = 22,
}: Props) => {
  const theme = useTheme();
  const size = Math.round(base * useUiScale());

  const edge = disabled ? theme.border : theme.mutedForeground;
  const fill = disabled ? theme.muted : theme.primary;

  return (
    <View
      className="items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        borderWidth: checked ? 0 : 1.5,
        borderColor: edge,
        backgroundColor: checked ? fill : 'transparent',
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {checked ? (
        <Check size={size * 0.62} strokeWidth={3} color={theme.background} />
      ) : null}
    </View>
  );
};
