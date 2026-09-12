import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

const SWAP_MS = 180;
const SHIFT = 20;

interface Props {
  index: number;
  children: React.ReactNode[];
}

export const TabPager = ({ index, children }: Props) => {
  const [leaving, setLeaving] = useState<{ at: number; forward: boolean }>();
  const previous = useRef(index);
  const [travel] = useState(() => new Animated.Value(1));

  useLayoutEffect(() => {
    if (previous.current === index) return;

    const from = previous.current;
    previous.current = index;

    setLeaving({ at: from, forward: index > from });
    travel.setValue(0);

    const run = Animated.timing(travel, {
      toValue: 1,
      duration: SWAP_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    run.start(({ finished }) => {
      if (finished) setLeaving(undefined);
    });

    return () => run.stop();
  }, [index, travel]);

  const forward = leaving?.forward ?? true;
  const away = forward ? -SHIFT : SHIFT;
  const toward = forward ? SHIFT : -SHIFT;

  return (
    <View className="flex-1 overflow-hidden">
      {leaving === undefined ? null : (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            opacity: travel.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0],
            }),
            transform: [
              {
                translateX: travel.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, away],
                }),
              },
            ],
          }}
        >
          {children[leaving.at]}
        </Animated.View>
      )}

      <Animated.View
        style={{
          flex: 1,
          opacity: travel,
          transform: [
            {
              translateX: travel.interpolate({
                inputRange: [0, 1],
                outputRange: [toward, 0],
              }),
            },
          ],
        }}
      >
        {children[index]}
      </Animated.View>
    </View>
  );
};
