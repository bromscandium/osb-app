import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';

const SPAN = 2000;

/**
 * Edge to edge stops the window shrinking for the keyboard, so anything
 * standing at the bottom has to step aside itself. The height Android reports
 * already counts the system bar, so the room left below is given back as the
 * bar rises rather than added to the lift.
 */
export const useKeyboardLift = (footing: number) => {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const resting = footing || insets.bottom;

  return {
    lift: keyboard.interpolate({
      inputRange: [0, resting, resting + SPAN],
      outputRange: [0, 0, -SPAN],
      extrapolate: 'clamp' as const,
    }),
    room: keyboard.interpolate({
      inputRange: [0, Math.max(1, resting)],
      outputRange: [resting, 0],
      extrapolate: 'clamp' as const,
    }),
  };
};
