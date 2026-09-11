export const SCREEN_ANIMATION = 'fade_from_bottom' as const;

export const SCREEN_ANIMATION_MS = 160;

export const SCREEN_GESTURE = {
  animation: SCREEN_ANIMATION,
  animationDuration: SCREEN_ANIMATION_MS,
  gestureEnabled: true,
  gestureDirection: 'horizontal' as const,
};
