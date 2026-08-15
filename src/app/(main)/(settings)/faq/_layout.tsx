import { Stack } from 'expo-router';

import { useTheme } from '@/lib/theme';

const FaqLayout = () => {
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

export default FaqLayout;
