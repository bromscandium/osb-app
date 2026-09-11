import { Stack } from 'expo-router/js-stack';
import { TransitionPresets } from 'expo-router/build/react-navigation/stack';

import { useTheme } from '@/lib/theme';

const GESTURE = {
  ...TransitionPresets.SlideFromRightIOS,
  gestureEnabled: true,
  gestureResponseDistance: 96,
};

const EditorLayout = () => {
  const palette = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        ...GESTURE,
        cardStyle: { backgroundColor: palette.background },
      }}
    />
  );
};

export default EditorLayout;
