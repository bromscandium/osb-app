import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

const OUT_MS = 90;
const IN_MS = 150;
const SHIFT = 16;

interface Props {
  index: number;
  children: React.ReactNode[];
}

export const TabPager = ({ index, children }: Props) => {
  const [shown, setShown] = useState(index);
  const wanted = useRef(index);
  const [progress] = useState(() => new Animated.Value(1));
  const [side] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (wanted.current === index) return;

    const forward = index > wanted.current;
    wanted.current = index;

    Animated.timing(progress, {
      toValue: 0,
      duration: OUT_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;

      setShown(index);
      side.setValue(forward ? SHIFT : -SHIFT);

      Animated.parallel([
        Animated.timing(progress, {
          toValue: 1,
          duration: IN_MS,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(side, {
          toValue: 0,
          duration: IN_MS,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [index, progress, side]);

  return (
    <View className="flex-1 overflow-hidden">
      <Animated.View
        style={{
          flex: 1,
          opacity: progress,
          transform: [{ translateX: side }],
        }}
      >
        {children[shown]}
      </Animated.View>
    </View>
  );
};
