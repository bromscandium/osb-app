import { Stack } from 'expo-router';

import { useTheme } from '@/lib/theme';

const AiLayout = () => {
  const palette = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: palette.background },
      }}
    />
  );
};

export default AiLayout;
