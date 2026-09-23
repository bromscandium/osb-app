import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icons/Icon';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import type { NodeDefinition } from '@/config/hub-config';
import { useTheme } from '@/lib/theme';
import { useTabsStore } from '@/store/tabs';

const ISLAND_LIFT = 34;
const GONE = 180;
const CELL = 96;
const SETTLE_MS = 320;
const SWIPE = 48;
const SHADE = 140;

interface Props {
  entries: readonly NodeDefinition[];
  active: string;
  span: number;
  away: boolean;
  onPick: (name: string) => void;
}

export const BottomTabBar = ({
  entries,
  active,
  span,
  away,
  onPick,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const position = useTabsStore((state) => state.position);
  const [shown] = useState(() => new Animated.Value(away ? 0 : 1));

  const follow = position
    ? position.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      })
    : shown;

  useEffect(() => {
    const run = Animated.timing(shown, {
      toValue: away ? 0 : 1,
      duration: SETTLE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    run.start();

    return () => run.stop();
  }, [away, shown]);

  const fading = {
    opacity: follow,
    transform: [
      {
        translateY: follow.interpolate({
          inputRange: [0, 1],
          outputRange: [GONE, 0],
        }),
      },
    ],
  };

  const dropping = {};

  const at = Math.max(
    0,
    entries.findIndex((entry) => entry.name === active),
  );

  const [slid] = useState(() => new Animated.Value(at));

  useEffect(() => {
    if (position) return;

    const run = Animated.timing(slid, {
      toValue: at,
      duration: SETTLE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    run.start();

    return () => run.stop();
  }, [at, position, slid]);

  const far = Math.max(2, span);

  const marking = position
    ? position.interpolate({
        inputRange: [0, 1, far, far + 1],
        outputRange: [0, CELL, CELL, CELL * 2],
        extrapolate: 'clamp',
      })
    : slid.interpolate({
        inputRange: [0, 1],
        outputRange: [0, CELL],
      });

  const step = (delta: number) => {
    const next = entries[at + delta];

    if (next) onPick(next.name);
  };

  const swipe = Gesture.Pan()
    .activeOffsetX([-SWIPE / 3, SWIPE / 3])
    .failOffsetY([-SWIPE, SWIPE])
    .onEnd((event) => {
      'worklet';
      if (Math.abs(event.translationX) < SWIPE) return;

      scheduleOnRN(step, event.translationX < 0 ? 1 : -1);
    });

  return (
    <>
      <Animated.View
        pointerEvents="none"
        className="absolute inset-x-0 bottom-0"
        style={{ height: insets.bottom + SHADE, opacity: follow }}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="island-shade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.background} stopOpacity={0} />
              <Stop offset="1" stopColor={theme.background} stopOpacity={0.9} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#island-shade)" />
        </Svg>
      </Animated.View>

      <Animated.View
        pointerEvents="box-none"
        className="absolute inset-x-0 bottom-0 items-center px-4"
        style={[{ paddingBottom: insets.bottom + ISLAND_LIFT }, fading]}
      >
        <Animated.View pointerEvents="box-none" style={dropping}>
          <GestureDetector gesture={swipe}>
            <View
              pointerEvents={away ? 'none' : 'auto'}
              className="flex-row items-stretch overflow-hidden rounded-lg border border-border"
              style={{ backgroundColor: theme.card }}
            >
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: 0,
                  width: CELL,
                  backgroundColor: `${theme.primary}1F`,
                  transform: [{ translateX: marking }],
                }}
              />

              {entries.map((entry) => {
                const chosen = entry.name === active;
                const color = chosen ? theme.primary : theme.mutedForeground;

                return (
                  <Press
                    key={entry.name}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: chosen }}
                    accessibilityLabel={t(entry.labelKey)}
                    onPress={() => onPick(entry.name)}
                    className="items-center justify-center gap-0.5 py-2.5"
                    style={{ width: CELL }}
                  >
                    <Icon
                      name={entry.icon}
                      size={20}
                      color={color}
                      strokeWidth={chosen ? 2.2 : 1.8}
                    />
                    <Text
                      variant="caption"
                      numberOfLines={1}
                      className="text-center"
                      style={{ color, fontSize: 10 }}
                    >
                      {t(entry.labelKey)}
                    </Text>
                  </Press>
                );
              })}
            </View>
          </GestureDetector>
        </Animated.View>
      </Animated.View>
    </>
  );
};
