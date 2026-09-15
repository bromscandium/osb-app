import { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';

interface Props {
  open: boolean;
  duration?: number;
  children: React.ReactNode;
}

export const Collapsible = ({ open, duration = 200, children }: Props) => {
  const [height, setHeight] = useState(0);
  const [shown] = useState(() => new Animated.Value(open ? 1 : 0));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      shown.setValue(open ? 1 : 0);

      return;
    }

    const moving = Animated.timing(shown, {
      toValue: open ? 1 : 0,
      duration,
      useNativeDriver: false,
    });

    moving.start();

    return () => moving.stop();
  }, [open, duration, shown]);

  return (
    <Animated.View
      pointerEvents={open ? 'auto' : 'none'}
      style={{
        overflow: 'hidden',
        opacity: shown,
        height: shown.interpolate({
          inputRange: [0, 1],
          outputRange: [0, height],
        }),
      }}
    >
      <View
        style={{ position: 'absolute', left: 0, right: 0 }}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      >
        {children}
      </View>
    </Animated.View>
  );
};
