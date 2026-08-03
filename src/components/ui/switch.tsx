import { Switch as RNSwitch } from 'react-native';

import { useTheme } from '@/lib/theme';

type Props = React.ComponentProps<typeof RNSwitch>;

export const Switch = ({ value, ...props }: Props) => {
  const theme = useTheme();

  return (
    <RNSwitch
      value={value}
      trackColor={{ false: theme.border, true: theme.primary }}
      thumbColor={theme.background}
      {...props}
    />
  );
};
