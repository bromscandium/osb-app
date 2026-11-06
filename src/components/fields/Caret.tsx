import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

import { useTheme } from '@/lib/theme';

const BLINK_MS = 620;

export const Caret = () => {
  const theme = useTheme();
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let live = true;

    void AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (!live || still) return;

      Animated.loop(
        Animated.sequence([
          Animated.timing(fade, {
            toValue: 0,
            duration: BLINK_MS,
            easing: (t) => Easing.step0(t),
            useNativeDriver: true,
          }),
          Animated.timing(fade, {
            toValue: 1,
            duration: BLINK_MS,
            easing: (t) => Easing.step0(t),
            useNativeDriver: true,
          }),
        ]),
      ).start();
    });

    return () => {
      live = false;
      fade.stopAnimation();
    };
  }, [fade]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{
        opacity: fade,
        width: 2,
        alignSelf: 'stretch',
        marginLeft: 4,
        borderRadius: 1,
        backgroundColor: theme.primary,
      }}
    />
  );
};
