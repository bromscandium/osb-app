import { Stack } from 'expo-router/js-stack';

import { SCREEN_GESTURE } from '@/config/navigation';

const TopicLayout = () => {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        ...SCREEN_GESTURE,
      }}
    />
  );
};

export default TopicLayout;
