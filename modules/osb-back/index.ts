import { requireOptionalNativeModule } from 'expo';
import type { EventSubscription } from 'expo-modules-core';

export interface BackMove {
  progress: number;
  edge: number;
  touchX: number;
  touchY: number;
}

type BackEvents = {
  onBackStarted: (move: BackMove) => void;
  onBackProgressed: (move: BackMove) => void;
  onBackCancelled: () => void;
  onBackInvoked: () => void;
};

type BackNative = {
  supported: () => boolean;
  listen: (on: boolean) => boolean;
  finish: () => boolean;
  addListener: <Name extends keyof BackEvents>(
    name: Name,
    listener: BackEvents[Name],
  ) => EventSubscription;
};

const native = requireOptionalNativeModule<BackNative>('OsbBack');

export const backGestureSupported = (): boolean => native?.supported() ?? false;

export const listenToBackGesture = (on: boolean): boolean =>
  native?.listen(on) ?? false;

export const finishActivity = (): boolean => native?.finish() ?? false;

export interface BackHandlers {
  started?: (move: BackMove) => void;
  progressed?: (move: BackMove) => void;
  cancelled?: () => void;
  invoked?: () => void;
}

export const onBackGesture = (handlers: BackHandlers): (() => void) => {
  if (!native) return () => undefined;

  const held: EventSubscription[] = [];

  if (handlers.started)
    held.push(native.addListener('onBackStarted', handlers.started));
  if (handlers.progressed)
    held.push(native.addListener('onBackProgressed', handlers.progressed));
  if (handlers.cancelled)
    held.push(native.addListener('onBackCancelled', handlers.cancelled));
  if (handlers.invoked)
    held.push(native.addListener('onBackInvoked', handlers.invoked));

  return () => {
    for (const one of held) one.remove();
  };
};
