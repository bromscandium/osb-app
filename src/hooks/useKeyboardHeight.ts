import { useEffect, useState } from 'react';
import { Animated, Keyboard, Platform } from 'react-native';

const SHOW = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
const HIDE = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

export const useKeyboardHeight = (): Animated.Value => {
  const [height] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const settle = (to: number, duration: number) => {
      if (Platform.OS !== 'ios') {
        height.setValue(to);
        return;
      }

      Animated.timing(height, {
        toValue: to,
        duration: duration || 180,
        useNativeDriver: false,
      }).start();
    };

    const shown = Keyboard.addListener(SHOW, (event) =>
      settle(event.endCoordinates.height, event.duration),
    );

    const hidden = Keyboard.addListener(HIDE, (event) =>
      settle(0, event.duration),
    );

    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [height]);

  return height;
};
