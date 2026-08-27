import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, type ViewStyle } from 'react-native';

interface Props {
  children: React.ReactNode;
  from?: number;
  duration?: number;
  style?: ViewStyle;
}

export const SlideIn = ({
  children,
  from = 24,
  duration = 200,
  style,
}: Props) => {
  const here = usePathname();
  const [shown] = useState(() => new Animated.Value(0));

  useEffect(() => {
    shown.setValue(0);

    const moving = Animated.timing(shown, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    moving.start();

    return () => moving.stop();
  }, [here, shown, duration]);

  return (
    <Animated.View
      style={[
        {
          flex: 1,
          opacity: shown,
          transform: [
            {
              translateX: shown.interpolate({
                inputRange: [0, 1],
                outputRange: [from, 0],
              }),
            },
          ],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
};
