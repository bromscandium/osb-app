import { useEffect, useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

const HEIGHT = 48;
const SETTLE = { duration: 260, easing: Easing.out(Easing.cubic) };
const SWIPE = 60;

export interface SlideTab<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  tabs: readonly SlideTab<T>[];
  value: T;
  onChange: (value: T) => void;
  above?: React.ReactNode;
  children: React.ReactNode[];
}

export const SlideTabs = <T extends string>({
  tabs,
  value,
  onChange,
  above,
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

  const slid = useSharedValue(0);
  const last = useSharedValue(0);

  useEffect(() => {
    last.value = at;
    slid.value = withTiming(at, SETTLE);
  }, [at, last, slid]);

  const step = useMemo(
    () => (delta: number) => {
      const next = tabs[at + delta];

      if (next) onChange(next.value);
    },
    [at, tabs, onChange],
  );

  const reach = tabs.length - 1;

  const swipeOf = () =>
    Gesture.Pan()
      .activeOffsetX([-SWIPE / 4, SWIPE / 4])
      .failOffsetY([-SWIPE / 2, SWIPE / 2])
      .onUpdate((event) => {
        'worklet';
        const raw = last.value - event.translationX / width;

        slid.value = Math.min(reach, Math.max(0, raw));
      })
      .onEnd((event) => {
        'worklet';
        const far = Math.abs(event.translationX) >= SWIPE;
        const delta = event.translationX < 0 ? 1 : -1;
        const target = last.value + delta;

        if (far && target >= 0 && target <= reach) {
          scheduleOnRN(step, delta);
          return;
        }

        slid.value = withTiming(last.value, SETTLE);
      });

  const swipe = swipeOf();

  const pages = useAnimatedStyle(() => ({
    transform: [{ translateX: -slid.value * width }],
  }));

  const mark = useAnimatedStyle(() => ({
    transform: [{ translateX: slid.value * cell }],
  }));

  return (
    <View className="flex-1">
      <View className="border-y border-border" style={{ height: HEIGHT }}>
        <Reanimated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              width: cell,
              height: HEIGHT,
              backgroundColor: `${theme.primary}1F`,
            },
            mark,
          ]}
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

      {above}

      <GestureDetector gesture={swipe}>
        <View className="flex-1 overflow-hidden">
          <Reanimated.View
            className="flex-1 flex-row"
            style={[{ width: width * count }, pages]}
          >
            {children.map((page, index) => (
              <View key={tabs[index]?.value ?? index} style={{ width }}>
                {page}
              </View>
            ))}
          </Reanimated.View>
        </View>
      </GestureDetector>
    </View>
  );
};
