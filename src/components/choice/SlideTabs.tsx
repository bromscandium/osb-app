import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

const HEIGHT = 48;
const SETTLE_MS = 260;
const SWIPE = 60;

export interface SlideTab<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  tabs: readonly SlideTab<T>[];
  value: T;
  onChange: (value: T) => void;
  children: React.ReactNode[];
}

export const SlideTabs = <T extends string>({
  tabs,
  value,
  onChange,
  children,
}: Props<T>) => {
  const theme = useTheme();
  const { width } = useWindowDimensions();

  const at = Math.max(
    0,
    tabs.findIndex((tab) => tab.value === value),
  );

  const count = Math.max(1, tabs.length);
  const cell = width / count;

  const [slid] = useState(() => new Animated.Value(at));

  useEffect(() => {
    const run = Animated.timing(slid, {
      toValue: at,
      duration: SETTLE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    run.start();

    return () => run.stop();
  }, [at, slid]);

  const step = useMemo(
    () => (delta: number) => {
      const next = tabs[at + delta];

      if (next) onChange(next.value);
    },
    [at, tabs, onChange],
  );

  const swipe = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-SWIPE / 4, SWIPE / 4])
        .failOffsetY([-SWIPE / 2, SWIPE / 2])
        .onUpdate((event) => {
          'worklet';
          slid.setValue(at - event.translationX / width);
        })
        .onEnd((event) => {
          'worklet';
          const far = Math.abs(event.translationX) >= SWIPE;
          const delta = event.translationX < 0 ? 1 : -1;

          if (far && tabs[at + delta]) {
            scheduleOnRN(step, delta);
            return;
          }

          slid.setValue(at);
        }),
    [at, step, slid, tabs, width],
  );

  const shift = slid.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -width],
  });

  const mark = slid.interpolate({
    inputRange: [0, 1],
    outputRange: [0, cell],
  });

  return (
    <View className="flex-1">
      <View className="border-y border-border" style={{ height: HEIGHT }}>
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: cell,
            height: HEIGHT,
            backgroundColor: `${theme.primary}1F`,
            transform: [{ translateX: mark }],
          }}
        />

        <View className="flex-row">
          {tabs.map((tab) => {
            const chosen = tab.value === value;

            return (
              <Press
                key={tab.value}
                accessibilityRole="tab"
                accessibilityState={{ selected: chosen }}
                onPress={() => onChange(tab.value)}
                className="flex-1 justify-center px-1"
                style={{ height: HEIGHT }}
              >
                <Text
                  variant="label"
                  numberOfLines={2}
                  className="text-center"
                  tone={chosen ? 'primary' : 'muted'}
                >
                  {tab.label}
                </Text>
              </Press>
            );
          })}
        </View>
      </View>

      <GestureDetector gesture={swipe}>
        <View className="flex-1 overflow-hidden">
          <Animated.View
            className="flex-1 flex-row"
            style={{
              width: width * count,
              transform: [{ translateX: shift }],
            }}
          >
            {children.map((page, index) => (
              <View key={tabs[index]?.value ?? index} style={{ width }}>
                {page}
              </View>
            ))}
          </Animated.View>
        </View>
      </GestureDetector>
    </View>
  );
};
