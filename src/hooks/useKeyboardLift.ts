import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';

const SPAN = 2000;

/**
 * Edge to edge stops the window shrinking for the keyboard, so anything
 * standing at the bottom has to step aside itself. It rises by the whole
 * reported height and gives back the room it was holding for the system bar,
 * which lands its lower edge on the keyboard rather than a bar's height above
 * it.
 */
export const useKeyboardLift = (footing: number) => {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const resting = footing || insets.bottom;

  return {
    lift: keyboard.interpolate({
      inputRange: [0, SPAN],
      outputRange: [0, -SPAN],
      extrapolate: 'clamp' as const,
    }),
    room: keyboard.interpolate({
      inputRange: [0, Math.max(1, resting)],
      outputRange: [resting, 0],
      extrapolate: 'clamp' as const,
    }),
  };
};
