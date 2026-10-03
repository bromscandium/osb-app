import type {
  StackCardInterpolatedStyle,
  StackCardInterpolationProps,
} from 'expo-router/build/react-navigation/stack';

export const SCREEN_ANIMATION_MS = 180;

const TIMING = {
  animation: 'timing' as const,
  config: { duration: SCREEN_ANIMATION_MS },
};

const INSTANT = {
  animation: 'timing' as const,
  config: { duration: 0 },
};

const slideOver = ({
  current,
  layouts,
}: StackCardInterpolationProps): StackCardInterpolatedStyle => ({
  cardStyle: {
    transform: [
      {
        translateX: current.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [layouts.screen.width, 0],
        }),
      },
    ],
  },
});

export const SCREEN_GESTURE = {
  gestureEnabled: false,
  detachPreviousScreen: false,
  cardStyle: { backgroundColor: 'transparent' },
  cardStyleInterpolator: slideOver,
  transitionSpec: { open: TIMING, close: INSTANT },
};
