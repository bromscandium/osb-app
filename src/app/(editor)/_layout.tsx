import { Stack } from 'expo-router/js-stack';

import { SCREEN_GESTURE } from '@/config/navigation';

const EditorLayout = () => {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        ...SCREEN_GESTURE,
      }}
    />
  );
};

export default EditorLayout;
