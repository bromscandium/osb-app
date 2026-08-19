import { useEffect, useState } from 'react';
import { Animated, type ViewStyle } from 'react-native';

interface Props {
  children: React.ReactNode;
  from?: number;
  duration?: number;
  style?: ViewStyle;
}

export const FadeIn = ({
  children,
  from = 8,
  duration = 200,
  style,
}: Props) => {
  const [shown] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const rising = Animated.timing(shown, {
      toValue: 1,
      duration,
      useNativeDriver: true,
    });

    rising.start();

    return () => rising.stop();
  }, [shown, duration]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: shown,
          transform: [
            {
              translateY: shown.interpolate({
                inputRange: [0, 1],
                outputRange: [from, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};
