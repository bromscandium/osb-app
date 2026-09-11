import { useAnimatedStyle } from 'react-native-reanimated';
import type { ViewStyle } from 'react-native';
import type { AnimatedStyle } from 'react-native-reanimated';

import {
  backPull,
  backSide,
  backSpan,
  CORNER,
  SHIFT,
  SHRINK,
} from '../domain/back-slide';

export const useBackSlide = (on: boolean): AnimatedStyle<ViewStyle> =>
  useAnimatedStyle(() => {
    if (!on) return {};

    return {
      transform: [
        {
          translateX: backPull.value * backSide.value * backSpan.value * SHIFT,
        },
        { scale: 1 - backPull.value * SHRINK },
      ],
      borderRadius: backPull.value * CORNER,
      overflow: 'hidden',
    };
  }, [on]);
