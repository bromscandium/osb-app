import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { BackHandler, useWindowDimensions } from 'react-native';
import {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type AnimatedStyle,
} from 'react-native-reanimated';
import type { ViewStyle } from 'react-native';

import {
  backGestureSupported,
  finishActivity,
  listenToBackGesture,
  onBackGesture,
} from '@modules/osb-back';
import { backGuarded, pressBack } from '../domain/back-stack';

const SHIFT = 0.2;
const SHRINK = 0.06;
const CORNER = 28;
const SETTLE = { damping: 22, stiffness: 260, mass: 0.7 };

export const leaveApp = (): void => {
  if (!finishActivity()) BackHandler.exitApp();
};

const leave = (): void => {
  if (pressBack()) return;

  if (router.canGoBack()) {
    router.back();

    return;
  }

  leaveApp();
};

export const useSystemBack = (): AnimatedStyle<ViewStyle> => {
  const { width } = useWindowDimensions();

  const pull = useSharedValue(0);
  const side = useSharedValue(1);
  const sliding = useRef(false);
  const span = useSharedValue(width);

  useEffect(() => {
    span.value = width;
  }, [span, width]);

  useEffect(() => {
    if (!backGestureSupported()) {
      const held = BackHandler.addEventListener('hardwareBackPress', () =>
        pressBack(),
      );

      return () => {
        held.remove();
      };
    }

    listenToBackGesture(true);

    const stop = onBackGesture({
      started: (move) => {
        sliding.current = !backGuarded() && router.canGoBack();

        if (!sliding.current) return;

        side.value = move.edge === 0 ? 1 : -1;
        pull.value = 0;
      },

      progressed: (move) => {
        if (sliding.current) pull.value = move.progress;
      },

      cancelled: () => {
        if (sliding.current) pull.value = withSpring(0, SETTLE);

        sliding.current = false;
      },

      invoked: () => {
        pull.value = 0;
        sliding.current = false;
        leave();
      },
    });

    return () => {
      stop();
      listenToBackGesture(false);
      pull.value = 0;
    };
  }, [pull, side]);

  return useAnimatedStyle(() => ({
    transform: [
      { translateX: pull.value * side.value * span.value * SHIFT },
      { scale: 1 - pull.value * SHRINK },
    ],
    borderRadius: pull.value * CORNER,
  }));
};
