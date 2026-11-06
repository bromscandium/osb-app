import { router } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, Keyboard, useWindowDimensions } from 'react-native';
import { Easing, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  backGestureSupported,
  finishActivity,
  listenToBackGesture,
  onBackGesture,
} from '@modules/osb-back';
import { SCREEN_ANIMATION_MS } from '@/config/navigation';
import { backDepth, backGuarded, pressBack } from '../domain/back-stack';
import {
  keyboardAtBack,
  keyboardOutcome,
  logBack,
  navigatorOutcome,
  stackOutcome,
  type BackOutcome,
  type BackSource,
  type KeyboardAtBack,
} from '../domain/back-log';
import {
  backOwner,
  backPull,
  backSide,
  backSpan,
  focusedPage,
  FOLLOW,
} from '../domain/back-slide';

const SETTLE = { damping: 28, stiffness: 170, mass: 0.9 };
const PART = {
  duration: 320,
  easing: Easing.bezier(0.32, 0.72, 0, 1),
};

export const leaveApp = (): void => {
  if (!finishActivity()) BackHandler.exitApp();
};

const KEYBOARD_ECHO_MS = 400;

let keyboardHiddenAt = 0;

Keyboard.addListener('keyboardDidHide', () => {
  keyboardHiddenAt = Date.now();
});

const keyboardJustClosed = (): boolean =>
  Date.now() - keyboardHiddenAt < KEYBOARD_ECHO_MS;

const keyboardNow = (): KeyboardAtBack =>
  keyboardAtBack(Keyboard.isVisible(), keyboardJustClosed());

const settleFirst = (keyboard: KeyboardAtBack): BackOutcome | null => {
  const outcome = keyboardOutcome(keyboard);

  if (outcome === 'keyboard') Keyboard.dismiss();
  if (outcome) return outcome;

  const depth = backDepth();

  return stackOutcome(pressBack(), depth);
};

const leave = (source: BackSource): void => {
  const keyboard = keyboardNow();
  const first = settleFirst(keyboard);

  if (first) {
    logBack(source, keyboard, first);
    return;
  }

  const canDismiss = router.canDismiss();
  logBack(source, keyboard, navigatorOutcome(canDismiss));

  if (canDismiss) router.dismiss();
  else leaveApp();
};

const onHardwareBack = (): boolean => {
  const keyboard = keyboardNow();
  const first = settleFirst(keyboard);

  logBack('hardware', keyboard, first ?? navigatorOutcome(router.canGoBack()));

  return first !== null;
};

const leaveAndSettle = (source: BackSource): void => {
  leave(source);

  setTimeout(() => {
    backPull.value = 0;
    backOwner.value = '';
  }, SCREEN_ANIMATION_MS);
};

export const slideBack = (): void => {
  if (keyboardNow() !== 'closed' || backGuarded() || !router.canDismiss()) {
    leave('header');
    return;
  }

  backSide.value = 1;
  backPull.value = 0;
  backOwner.value = focusedPage.value;
  backPull.value = withTiming(1, PART, () => {
    scheduleOnRN(leaveAndSettle, 'header');
  });
};

export const useSystemBack = (): void => {
  const { width } = useWindowDimensions();

  useEffect(() => {
    backSpan.value = width;
  }, [width]);

  useEffect(() => {
    let held: { remove: () => void } | undefined;

    const after = setTimeout(() => {
      held = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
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
        sliding =
          keyboardNow() === 'closed' && !backGuarded() && router.canDismiss();

        if (!sliding) return;

        backSide.value = move.edge === 0 ? 1 : -1;
        backPull.value = 0;
        backOwner.value = focusedPage.value;
      },

      progressed: (move) => {
        if (sliding) backPull.value = move.progress * FOLLOW;
      },

      cancelled: () => {
        if (sliding) backPull.value = withSpring(0, SETTLE);

        sliding = false;
      },

      invoked: () => {
        if (!sliding) {
          leave('gesture');
          return;
        }

        sliding = false;
        backPull.value = withTiming(1, PART, () => {
          scheduleOnRN(leaveAndSettle, 'gesture');
        });
      },
    });

    return () => {
      stop();
      listenToBackGesture(false);
      backPull.value = 0;
    };
  }, []);
};
