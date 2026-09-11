import { Stack } from 'expo-router';

import { SCREEN_GESTURE } from '@/config/navigation';
import { useTheme } from '@/lib/theme';

const EditorLayout = () => {
  const palette = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        ...SCREEN_GESTURE,
        contentStyle: { backgroundColor: palette.background },
      }}
    />
  );
};

export default EditorLayout;
