import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';

export const useKeyboardLift = (footing: number) => {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const resting = Math.max(footing, insets.bottom);

  return {
    height: keyboard,
    room: keyboard.interpolate({
      inputRange: [0, Math.max(1, resting)],
      outputRange: [resting, 0],
      extrapolate: 'clamp' as const,
    }),
  };
};
