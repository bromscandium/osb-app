export const SCREEN_ANIMATION = 'slide_from_right' as const;

export const SCREEN_ANIMATION_MS = 200;

export const SCREEN_GESTURE = {
  animation: SCREEN_ANIMATION,
  animationDuration: SCREEN_ANIMATION_MS,
  gestureEnabled: true,
  gestureDirection: 'horizontal' as const,
};

export const EDGE_SWIPE_WIDTH = 32;
