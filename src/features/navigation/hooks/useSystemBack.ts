import { router } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, useWindowDimensions } from 'react-native';
import { Easing, withSpring, withTiming } from 'react-native-reanimated';

import {
  backGestureSupported,
  finishActivity,
  listenToBackGesture,
  onBackGesture,
} from '@modules/osb-back';
import { backGuarded, pressBack } from '../domain/back-stack';
import { backPull, backSide, backSpan } from '../domain/back-slide';

const SETTLE = { damping: 28, stiffness: 170, mass: 0.9 };
const PART = {
  duration: 320,
  easing: Easing.bezier(0.32, 0.72, 0, 1),
};

export const leaveApp = (): void => {
  if (!finishActivity()) BackHandler.exitApp();
};

const leave = (): void => {
  if (pressBack()) return;

  if (router.canDismiss()) {
    router.back();

    return;
  }

  leaveApp();
};

export const useSystemBack = (): void => {
  const { width } = useWindowDimensions();

  useEffect(() => {
    backSpan.value = width;
  }, [width]);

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

    let sliding = false;

    const stop = onBackGesture({
      started: (move) => {
        sliding = !backGuarded() && router.canDismiss();

        if (!sliding) return;

        backSide.value = move.edge === 0 ? 1 : -1;
        backPull.value = 0;
      },

      progressed: (move) => {
        if (sliding) backPull.value = move.progress;
      },

      cancelled: () => {
        if (sliding) backPull.value = withSpring(0, SETTLE);

        sliding = false;
      },

      invoked: () => {
        backPull.value = withTiming(0, PART);
        sliding = false;
        leave();
      },
    });

    return () => {
      stop();
      listenToBackGesture(false);
      backPull.value = 0;
    };
  }, []);
};
