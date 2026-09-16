import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

const FADE_MS = 140;
const SWIPE = 60;

interface Props {
  index: number;
  onIndex?: (index: number) => void;
  children: React.ReactNode[];
}

export const TabPager = ({ index, onIndex, children }: Props) => {
  const [shown, setShown] = useState(index);
  const [light] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (shown === index) return;

    const out = Animated.timing(light, {
      toValue: 0,
      duration: FADE_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    });

    out.start(({ finished }) => {
      if (finished) setShown(index);
    });

    return () => out.stop();
  }, [index, light, shown]);

  useEffect(() => {
    if (shown !== index) return;

    const back = Animated.timing(light, {
      toValue: 1,
      duration: FADE_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });

    back.start();

    return () => back.stop();
  }, [index, light, shown]);

  const step = useMemo(
    () => (delta: number) => {
      const next = index + delta;

      if (next >= 0 && next < children.length) onIndex?.(next);
    },
    [index, children.length, onIndex],
  );

  const swipe = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-SWIPE / 3, SWIPE / 3])
        .failOffsetY([-SWIPE / 2, SWIPE / 2])
        .onEnd((event) => {
          'worklet';
          if (Math.abs(event.translationX) < SWIPE) return;

          scheduleOnRN(step, event.translationX < 0 ? 1 : -1);
        }),
    [step],
  );

  const page = (
    <Animated.View style={{ flex: 1, opacity: light }}>
      {children[shown]}
    </Animated.View>
  );

  return (
    <View className="flex-1 overflow-hidden">
      {onIndex ? (
        <GestureDetector gesture={swipe}>{page}</GestureDetector>
      ) : (
        page
      )}
    </View>
  );
};
