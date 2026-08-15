import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';

/**
 * Edge to edge stops the window shrinking for the keyboard, so the column
 * has to give up the room itself: a spacer of the reported height sits below
 * everything, and the padding held for the system bar is released as it
 * grows. Anything above shrinks, which is what carries the last message up
 * instead of leaving it behind the keys.
 */
export const useKeyboardLift = (footing: number) => {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const resting = footing || insets.bottom;

  return {
    height: keyboard,
    room: keyboard.interpolate({
      inputRange: [0, Math.max(1, resting)],
      outputRange: [resting, 0],
      extrapolate: 'clamp' as const,
    }),
  };
};
