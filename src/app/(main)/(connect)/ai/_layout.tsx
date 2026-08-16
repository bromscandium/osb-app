import { Stack } from 'expo-router';

import { SCREEN_ANIMATION } from '@/config/navigation';
import { useTheme } from '@/lib/theme';

const AiLayout = () => {
  const palette = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: SCREEN_ANIMATION,
        contentStyle: { backgroundColor: palette.background },
      }}
    />
  );
};

export default AiLayout;
