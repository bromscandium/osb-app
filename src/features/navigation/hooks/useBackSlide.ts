import { useEffect } from 'react';
import { useAnimatedStyle } from 'react-native-reanimated';
import type { ViewStyle } from 'react-native';
import type { AnimatedStyle } from 'react-native-reanimated';

import {
  backOwner,
  backPull,
  backSide,
  backSpan,
  CORNER,
  focusedPage,
  SHIFT,
  SHRINK,
} from '../domain/back-slide';

export const useBackSlide = (
  page: string,
  focused: boolean,
): AnimatedStyle<ViewStyle> => {
  useEffect(() => {
    if (focused) focusedPage.value = page;
  }, [focused, page]);

  return useAnimatedStyle(() => {
    if (backOwner.value !== page) return {};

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
  }, [page]);
};
