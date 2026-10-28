import { useEffect, useState } from 'react';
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

let mounted = 0;
const focusedPages = new Map<string, number>();

const settleFocus = () => {
  let top = '';
  let order = -1;
  focusedPages.forEach((seen, page) => {
    if (seen > order) {
      order = seen;
      top = page;
    }
  });
  focusedPage.value = top;
};

export const useBackSlide = (
  page: string,
  focused: boolean,
): AnimatedStyle<ViewStyle> => {
  const [order] = useState(() => (mounted += 1));

  useEffect(() => {
    if (!focused) return;
    focusedPages.set(page, order);
    settleFocus();
    return () => {
      focusedPages.delete(page);
      settleFocus();
    };
  }, [focused, page, order]);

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
