import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

const FADE_MS = 140;

interface Props {
  index: number;
  children: React.ReactNode[];
}

export const TabPager = ({ index, children }: Props) => {
  const [shown, setShown] = useState(index);
  const [light] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (shown === index) return;

    const out = Animated.timing(light, {
      toValue: 0,
      duration: FADE_MS,
      easing: Easing.in(Easing.poly(2)),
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
      easing: Easing.out(Easing.poly(2)),
      useNativeDriver: true,
    });

    back.start();

    return () => back.stop();
  }, [index, light, shown]);

  const page = (
    <Animated.View style={{ flex: 1, opacity: light }}>
      {children[shown]}
    </Animated.View>
  );

  return <View className="flex-1 overflow-hidden">{page}</View>;
};
