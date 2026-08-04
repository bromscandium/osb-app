import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/lib/theme';

interface Props {
  size?: number;
}

const BARS = 3;
const STEP = 260;
const MIN_SCALE = 0.35;

export const CustomLoader = ({ size = 44 }: Props) => {
  const theme = useTheme();

  const progress = [useSharedValue(0), useSharedValue(0), useSharedValue(0)];

  useEffect(() => {
    progress.forEach((value, index) => {
      value.value = withDelay(
        index * STEP,
        withRepeat(
          withSequence(
            withTiming(1, {
              duration: STEP * 2,
              easing: Easing.inOut(Easing.cubic),
            }),
            withTiming(0, {
              duration: STEP * 2,
              easing: Easing.inOut(Easing.cubic),
            }),
          ),
          -1,
          false,
        ),
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const barWidth = size / (BARS * 2 - 1);

  const styles = [
    useAnimatedStyle(() => ({
      height: size * (MIN_SCALE + progress[0]!.value * (1 - MIN_SCALE)),
    })),
    useAnimatedStyle(() => ({
      height: size * (MIN_SCALE + progress[1]!.value * (1 - MIN_SCALE)),
    })),
    useAnimatedStyle(() => ({
      height: size * (MIN_SCALE + progress[2]!.value * (1 - MIN_SCALE)),
    })),
  ];

  const bars = useMemo(() => [0, 1, 2], []);

  return (
    <View
      accessibilityRole="progressbar"
      className="flex-row items-end justify-center"
      style={{ height: size, gap: barWidth }}
    >
      {bars.map((index) => (
        <Animated.View
          key={index}
          style={[
            {
              width: barWidth,
              borderRadius: barWidth / 2,
              backgroundColor: theme.primary,
            },
            styles[index],
          ]}
        />
      ))}
    </View>
  );
};
