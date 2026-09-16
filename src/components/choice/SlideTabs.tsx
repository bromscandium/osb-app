import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

const HEIGHT = 48;
const SETTLE_MS = 220;
const FADE_MS = 140;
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

  const at = Math.max(
    0,
    tabs.findIndex((tab) => tab.value === value),
  );

  const [span, setSpan] = useState(0);
  const [shown, setShown] = useState(at);
  const [slid] = useState(() => new Animated.Value(at));
  const [light] = useState(() => new Animated.Value(1));

  const count = Math.max(1, tabs.length);
  const cell = span / count;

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

  useEffect(() => {
    if (shown === at) return;

    const out = Animated.timing(light, {
      toValue: 0,
      duration: FADE_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    });

    out.start(({ finished }) => {
      if (finished) setShown(at);
    });

    return () => out.stop();
  }, [at, light, shown]);

  useEffect(() => {
    if (shown !== at) return;

    const back = Animated.timing(light, {
      toValue: 1,
      duration: FADE_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });

    back.start();

    return () => back.stop();
  }, [at, light, shown]);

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
        .activeOffsetX([-SWIPE / 3, SWIPE / 3])
        .failOffsetY([-SWIPE / 2, SWIPE / 2])
        .onEnd((event) => {
          'worklet';
          if (Math.abs(event.translationX) < SWIPE) return;

          scheduleOnRN(step, event.translationX < 0 ? 1 : -1);
        }),
    [step],
  );

  return (
    <View className="flex-1">
      <View className="border-y border-border">
        <View
          onLayout={(event) => setSpan(event.nativeEvent.layout.width)}
          style={{ height: HEIGHT }}
        >
          {span > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: cell,
                height: HEIGHT,
                backgroundColor: `${theme.primary}1F`,
                transform: [
                  {
                    translateX: slid.interpolate({
                      inputRange: [0, Math.max(1, count - 1)],
                      outputRange: [0, cell * (count - 1)],
                    }),
                  },
                ],
              }}
            />
          ) : null}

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
      </View>

      <GestureDetector gesture={swipe}>
        <Animated.View style={{ flex: 1, opacity: light }}>
          {children[shown]}
        </Animated.View>
      </GestureDetector>
    </View>
  );
};
