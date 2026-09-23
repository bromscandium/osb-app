import { useState } from 'react';
import { Animated } from 'react-native';
import { useKeyboardHandler } from 'react-native-keyboard-controller';
import { scheduleOnRN } from 'react-native-worklets';

export const useKeyboardHeight = (): Animated.Value => {
  const [height] = useState(() => new Animated.Value(0));

  const follow = (to: number) => height.setValue(to);

  useKeyboardHandler(
    {
      onMove: (event) => {
        'worklet';
        scheduleOnRN(follow, event.height);
      },
      onEnd: (event) => {
        'worklet';
        scheduleOnRN(follow, event.height);
      },
    },
    [],
  );

  return height;
};
