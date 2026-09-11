import { router } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler } from 'react-native';

import {
  backGestureSupported,
  finishActivity,
  listenToBackGesture,
  onBackGesture,
} from '@modules/osb-back';
import { pressBack } from '../domain/back-stack';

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
  useEffect(() => {
    if (!backGestureSupported()) {
      const held = BackHandler.addEventListener('hardwareBackPress', () => {
        if (pressBack()) return true;

        return false;
      });

      return () => {
        held.remove();
      };
    }

    listenToBackGesture(true);

    const stop = onBackGesture({ invoked: leave });

    return () => {
      stop();
      listenToBackGesture(false);
    };
  }, []);
};
