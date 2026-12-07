import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, Platform, View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import type { NodeDefinition } from '@/config/hub-config';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import { useUiScale } from '@/hooks/useSquare';
import { useTextScale } from '@/hooks/useTextScale';
import { useTabsStore } from '@/store/tabs';

const IS_IOS = Platform.OS === 'ios';
const ISLAND_LIFT = IS_IOS ? 8 : 34;
const PILL_PAD = IS_IOS ? 4 : 0;
const PILL_RADIUS = 999;
const GONE = 180;
const CELL_BASE = 84;
const LABEL_SIZE = 11;
const SETTLE_MS = 320;
const SWIPE = 48;
const SHADE = 120;

interface IslandShellProps {
  away: boolean;
  children: React.ReactNode;
}

const IslandShell = ({ away, children }: IslandShellProps) => {
  const theme = useTheme();
  const scheme = useResolvedScheme();

  if (IS_IOS && isLiquidGlassAvailable() && isGlassEffectAPIAvailable()) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme={scheme}
        isInteractive
        pointerEvents={away ? 'none' : 'auto'}
        style={{
          flexDirection: 'row',
          alignItems: 'stretch',
          overflow: 'hidden',
          borderRadius: PILL_RADIUS,
          padding: PILL_PAD,
        }}
      >
        {children}
      </GlassView>
    );
  }

  if (IS_IOS) {
    return (
      <View
        pointerEvents={away ? 'none' : 'auto'}
        className="flex-row items-stretch overflow-hidden border border-border"
        style={{
          backgroundColor: theme.card,
          borderRadius: PILL_RADIUS,
          padding: PILL_PAD,
        }}
      >
        {children}
      </View>
    );
  }

  return (
    <View
      pointerEvents={away ? 'none' : 'auto'}
      className="flex-row items-stretch overflow-hidden rounded-lg border border-border"
      style={{ backgroundColor: theme.card }}
    >
      {children}
    </View>
  );
};

interface TapTargetProps {
  onTap: () => void;
  children: React.ReactElement;
}

const TapTarget = ({ onTap, children }: TapTargetProps) => {
  const tap = useTapGesture({
    onActivate: () => {
      'worklet';
      scheduleOnRN(onTap);
    },
  });

  return <GestureDetector gesture={tap}>{children}</GestureDetector>;
};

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
  const scale = useUiScale();
  const textScale = useTextScale().scale;
  const CELL = Math.round(CELL_BASE * scale);
  const [shown] = useState(() => new Animated.Value(away ? 0 : 1));

  const follow = position
    ? position.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      })
    : shown.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  useEffect(() => {
    const run = Animated.timing(shown, {
      toValue: away ? 0 : 1,
      duration: SETTLE_MS,
      easing: Easing.out(Easing.poly(3)),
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
    const run = Animated.timing(slid, {
      toValue: at,
      duration: SETTLE_MS,
      easing: Easing.out(Easing.poly(3)),
      useNativeDriver: false,
    });

    run.start();

    return () => run.stop();
  }, [at, slid]);

  const marking = slid.interpolate({
    inputRange: [0, 1],
    outputRange: [0, CELL],
  });

  const step = (delta: number) => {
    const next = entries[at + delta];

    if (next) onPick(next.name);
  };

  const swipe = usePanGesture({
    activeOffsetX: [-SWIPE / 3, SWIPE / 3],
    failOffsetY: [-SWIPE, SWIPE],
    onDeactivate: (event) => {
      'worklet';
      if (Math.abs(event.translationX) < SWIPE) return;

      scheduleOnRN(step, event.translationX < 0 ? 1 : -1);
    },
  });

  return (
    <>
      {IS_IOS ? null : (
        <Animated.View
          pointerEvents="none"
          className="absolute inset-x-0 bottom-0"
          style={{ height: insets.bottom + SHADE, opacity: follow }}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="screen-shade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={theme.shade} stopOpacity={0} />
                <Stop offset="1" stopColor={theme.shade} stopOpacity={0.35} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#screen-shade)" />
          </Svg>
        </Animated.View>
      )}

      <Animated.View
        pointerEvents="box-none"
        className="absolute inset-x-0 bottom-0 items-center px-4"
        style={[{ paddingBottom: insets.bottom + ISLAND_LIFT }, fading]}
      >
        <Animated.View pointerEvents="box-none" style={dropping}>
          <GestureDetector gesture={swipe}>
            <IslandShell away={away}>
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: PILL_PAD,
                  bottom: PILL_PAD,
                  left: PILL_PAD,
                  width: CELL,
                  borderRadius: IS_IOS ? PILL_RADIUS : 0,
                  backgroundColor: `${theme.primary}1F`,
                  transform: [{ translateX: marking }],
                }}
              />

              {entries.map((entry) => {
                const chosen = entry.name === active;
                const color = chosen ? theme.primary : theme.mutedForeground;

                return (
                  <TapTarget key={entry.name} onTap={() => onPick(entry.name)}>
                    <View
                      accessible
                      accessibilityRole="tab"
                      accessibilityState={{ selected: chosen }}
                      accessibilityLabel={t(entry.labelKey)}
                      accessibilityActions={[{ name: 'activate' }]}
                      onAccessibilityAction={() => onPick(entry.name)}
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
                        style={{
                          color,
                          fontSize: LABEL_SIZE * textScale,
                          fontWeight: '600',
                        }}
                      >
                        {t(entry.labelKey)}
                      </Text>
                    </View>
                  </TapTarget>
                );
              })}
            </IslandShell>
          </GestureDetector>
        </Animated.View>
      </Animated.View>
    </>
  );
};
