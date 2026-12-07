import { Stack as NativeStack } from 'expo-router';
import { Stack as JsStack } from 'expo-router/js-stack';
import { Platform } from 'react-native';

import { SCREEN_GESTURE } from '@/config/navigation';
import { useTheme } from '@/lib/theme';

export const PlatformStack = () => {
  const theme = useTheme();

  if (Platform.OS === 'ios') {
    return (
      <NativeStack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
          headerBackButtonDisplayMode: 'minimal',
          headerShadowVisible: false,
          headerTintColor: theme.foreground,
          headerStyle: { backgroundColor: theme.background },
        }}
      />
    );
  }

  return (
    <JsStack
      screenOptions={{
        headerShown: false,
        ...SCREEN_GESTURE,
      }}
    />
  );
};
