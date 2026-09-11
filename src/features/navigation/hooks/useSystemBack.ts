import { router } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, useWindowDimensions } from 'react-native';
import { withSpring, withTiming } from 'react-native-reanimated';

import {
  backGestureSupported,
  finishActivity,
  listenToBackGesture,
  onBackGesture,
} from '@modules/osb-back';
import { backGuarded, pressBack } from '../domain/back-stack';
import { backPull, backSide, backSpan } from '../domain/back-slide';

const SETTLE = { damping: 22, stiffness: 260, mass: 0.7 };
const PART = { duration: 220 };

let armed = false;

export const armExit = (on: boolean): void => {
  if (armed === on) return;

  armed = on;
  listenToBackGesture(!on);
};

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

    listenToBackGesture(!armed);

    let sliding = false;

    const stop = onBackGesture({
      started: (move) => {
        sliding = !backGuarded() && router.canGoBack();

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
      armed = false;
      backPull.value = 0;
    };
  }, []);
};
