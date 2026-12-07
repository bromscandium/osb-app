import { Platform, Switch as RNSwitch } from 'react-native';

import { logTap } from '@/lib/log/ui';
import { useTheme } from '@/lib/theme';

type Props = React.ComponentProps<typeof RNSwitch>;

export const Switch = ({ value, onValueChange, ...props }: Props) => {
  const theme = useTheme();

  return (
    <RNSwitch
      value={value}
      trackColor={{ false: theme.border, true: theme.primary }}
      thumbColor={Platform.OS === 'ios' ? undefined : theme.background}
      onValueChange={
        onValueChange
          ? (next) => {
              logTap({ kind: 'switch', label: props.accessibilityLabel });
              return onValueChange(next);
            }
          : undefined
      }
      {...props}
    />
  );
};
