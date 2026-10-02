import { router } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, Keyboard, useWindowDimensions } from 'react-native';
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

const closeKeyboard = (): boolean => {
  if (!Keyboard.isVisible()) return false;

  Keyboard.dismiss();

  return true;
};

const leave = (): void => {
  if (closeKeyboard() || pressBack()) return;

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
    let held: { remove: () => void } | undefined;

    const after = setTimeout(() => {
      held = BackHandler.addEventListener(
        'hardwareBackPress',
        () => closeKeyboard() || pressBack(),
      );
    });

    return () => {
      clearTimeout(after);
      held?.remove();
    };
  }, []);

  useEffect(() => {
    if (!backGestureSupported()) return;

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
