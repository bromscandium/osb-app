import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export interface RailOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
}

interface Props<T extends string> {
  options: readonly RailOption<T>[];
  value: T;
  onChange: (value: T) => void;
  onReorder?: (order: T[]) => void;
}

export const RAIL_WIDTH = 74;

const SWIPE = 40;
const BUTTON = 54;
const GAP = 4;
const CELL = BUTTON + GAP;
const HOLD_MS = 220;

const moved = <T,>(order: readonly T[], from: number, to: number): T[] => {
  const held = [...order];
  const [one] = held.splice(from, 1);

  if (one === undefined) return held;

  held.splice(to, 0, one);

  return held;
};

export const SideRail = <T extends string>({
  options,
  value,
  onChange,
  onReorder,
}: Props<T>) => {
  const theme = useTheme();

  const [held, setHeld] = useState<number | null>(null);

  const lift = useSharedValue(0);
  const slid = useSharedValue(0);
  const from = useSharedValue(-1);

  const step = useMemo(
    () => (delta: number) => {
      const at = options.findIndex((option) => option.value === value);
      const next = options[at + delta];

      if (next) onChange(next.value);
    },
    [options, value, onChange],
  );

  const settle = useCallback(
    (at: number, by: number) => {
      setHeld(null);

      if (by !== 0)
        onReorder?.(
          moved(
            options.map((one) => one.value),
            at,
            at + by,
          ),
        );
    },
    [options, onReorder],
  );

  const slide = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-SWIPE / 2, SWIPE / 2])
        .failOffsetX([-SWIPE / 2, SWIPE / 2])
        .onEnd((event) => {
          'worklet';
          if (Math.abs(event.translationY) < SWIPE) return;

          scheduleOnRN(step, event.translationY < 0 ? 1 : -1);
        }),
    [step],
  );

  const dragOf = (at: number, last: number) =>
    Gesture.Pan()
      .activateAfterLongPress(HOLD_MS)
      .onStart(() => {
        'worklet';
        slid.value = 0;
        lift.value = 0;
        from.value = at;

        scheduleOnRN(setHeld, at);
      })
      .onUpdate((event) => {
        'worklet';
        const wanted = Math.round(event.translationY / CELL);

        slid.value = Math.max(-at, Math.min(last - at, wanted));
        lift.value = event.translationY;
      })
      .onFinalize(() => {
        'worklet';
        const by = slid.value;

        lift.value = withTiming(0, { duration: 120 });
        from.value = -1;
        slid.value = 0;

        scheduleOnRN(settle, at, by);
      });

  const last = options.length - 1;

  return (
    <View
      className="gap-1 border-r border-border"
      style={{ width: RAIL_WIDTH }}
    >
      {options.map((option, at) => (
        <RailButton
          key={option.value}
          at={at}
          option={option}
          chosen={option.value === value}
          dragging={held === at}
          lift={lift}
          slid={slid}
          from={from}
          gesture={
            onReorder ? Gesture.Exclusive(dragOf(at, last), slide) : slide
          }
          theme={theme}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
};

interface ButtonProps<T extends string> {
  at: number;
  option: RailOption<T>;
  chosen: boolean;
  dragging: boolean;
  lift: ReturnType<typeof useSharedValue<number>>;
  slid: ReturnType<typeof useSharedValue<number>>;
  from: ReturnType<typeof useSharedValue<number>>;
  gesture:
    ReturnType<typeof Gesture.Exclusive> | ReturnType<typeof Gesture.Pan>;
  theme: ReturnType<typeof useTheme>;
  onPress: () => void;
}

const RailButton = <T extends string>({
  at,
  option,
  chosen,
  dragging,
  lift,
  slid,
  from,
  gesture,
  theme,
  onPress,
}: ButtonProps<T>) => {
  const float = useAnimatedStyle(() => {
    if (from.value < 0) return {};

    if (from.value === at)
      return {
        transform: [{ translateY: lift.value }],
        zIndex: 2,
        opacity: 0.95,
      };

    const to = from.value + slid.value;

    const shifted =
      (at > from.value && at <= to) || (at < from.value && at >= to);

    return {
      transform: [
        {
          translateY: withTiming(
            shifted ? (at > from.value ? -CELL : CELL) : 0,
            { duration: 120 },
          ),
        },
      ],
    };
  });

  return (
    <Reanimated.View style={float}>
      <GestureDetector gesture={gesture}>
        <Press
          accessibilityRole="tab"
          accessibilityState={{ selected: chosen }}
          onPress={onPress}
          className="items-center justify-center gap-1 px-1"
          style={[
            { height: BUTTON },
            chosen ? { backgroundColor: `${theme.primary}1F` } : undefined,
            dragging ? { backgroundColor: theme.muted } : undefined,
          ]}
        >
          {option.icon ? (
            <Icon
              name={option.icon}
              size={18}
              strokeWidth={chosen ? 2.2 : 1.8}
              color={chosen ? theme.primary : theme.mutedForeground}
            />
          ) : null}

          <Text
            variant="caption"
            numberOfLines={2}
            className="text-center"
            tone={chosen ? 'primary' : 'muted'}
          >
            {option.label}
          </Text>
        </Press>
      </GestureDetector>
    </Reanimated.View>
  );
};
