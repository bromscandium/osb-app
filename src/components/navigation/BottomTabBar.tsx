import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icons/Icon';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import type { NodeDefinition } from '@/config/hub-config';
import { useTheme } from '@/lib/theme';
import { useTabsStore } from '@/store/tabs';

const ISLAND_LIFT = 34;
const GONE = 180;
const SETTLE_MS = 320;
const SWIPE = 48;

interface Props {
  entries: readonly NodeDefinition[];
  active: string;
  away: boolean;
  onPick: (name: string) => void;
}

export const BottomTabBar = ({ entries, active, away, onPick }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const position = useTabsStore((state) => state.position);
  const [shown] = useState(() => new Animated.Value(away ? 0 : 1));

  useEffect(() => {
    if (!position) return;

    const id = position.addListener((state: { value: number }) => {
      shown.setValue(Math.min(1, Math.max(0, state.value)));
    });

    return () => position.removeListener(id);
  }, [position, shown]);

  useEffect(() => {
    if (position) return;

    const run = Animated.timing(shown, {
      toValue: away ? 0 : 1,
      duration: SETTLE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    run.start();

    return () => run.stop();
  }, [away, position, shown]);

  const sliding = {
    opacity: shown,
    transform: [
      {
        translateY: shown.interpolate({
          inputRange: [0, 1],
          outputRange: [GONE, 0],
        }),
      },
    ],
  };

  const at = entries.findIndex((entry) => entry.name === active);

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
    <Animated.View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 items-center px-4"
      style={[{ paddingBottom: insets.bottom + ISLAND_LIFT }, sliding]}
    >
      <GestureDetector gesture={swipe}>
        <View
          pointerEvents={away ? 'none' : 'auto'}
          className="flex-row items-stretch overflow-hidden rounded-lg border border-border"
          style={{ backgroundColor: theme.card }}
        >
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
                className="w-24 items-center justify-center gap-0.5 py-2.5"
                style={
                  chosen ? { backgroundColor: `${theme.primary}1F` } : undefined
                }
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
  );
};
