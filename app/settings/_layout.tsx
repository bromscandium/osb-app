import { Stack } from 'expo-router';

import { useTheme } from '@/lib/theme';

const SettingsLayout = () => {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.foreground,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.background },
      }}
    />
  );
};

export default SettingsLayout;
