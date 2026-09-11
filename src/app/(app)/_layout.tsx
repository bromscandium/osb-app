import { Stack } from 'expo-router';

import { SCREEN_GESTURE } from '@/config/navigation';

const AppLayout = () => (
  <Stack
    screenOptions={{
      headerShown: false,
      ...SCREEN_GESTURE,
      contentStyle: { backgroundColor: 'transparent' },
    }}
  >
    <Stack.Screen name="(dashboard)" options={{ gestureEnabled: false }} />
    <Stack.Screen
      name="(modal)/quick-add"
      options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
    />
    <Stack.Screen name="(auth)/lock" options={{ presentation: 'modal' }} />
  </Stack>
);

export default AppLayout;
