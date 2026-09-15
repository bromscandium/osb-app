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

const moved = <T,>(order: readonly T[], one: T, delta: number): T[] => {
  const at = order.indexOf(one);
  const to = at + delta;

  if (at < 0 || to < 0 || to >= order.length) return [...order];

  const held = order.filter((entry) => entry !== one);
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

  const [held, setHeld] = useState<T | null>(null);
  const [dragged, setDragged] = useState<T[] | null>(null);

  const lift = useSharedValue(0);
  const slid = useSharedValue(0);
  const base = useSharedValue<T[]>([]);

  const live = useMemo(
    () =>
      dragged
        ? dragged.flatMap((key) => options.filter((one) => one.value === key))
        : options,
    [dragged, options],
  );

  const step = useMemo(
    () => (delta: number) => {
      const at = live.findIndex((option) => option.value === value);
      const next = live[at + delta];

      if (next) onChange(next.value);
    },
    [live, value, onChange],
  );

  const place = useCallback(
    (one: T, delta: number) => {
      setDragged(moved(base.value, one, delta));
    },
    [base],
  );

  const settle = useCallback(() => {
    setHeld(null);

    setDragged((order) => {
      if (order) onReorder?.(order);

      return null;
    });
  }, [onReorder]);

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

  const dragOf = (one: T, order: readonly T[]) =>
    Gesture.Pan()
      .activateAfterLongPress(HOLD_MS)
      .onStart(() => {
        slid.value = 0;
        lift.value = 0;
        base.value = [...order];
        scheduleOnRN(setHeld, one);
      })
      .onUpdate((event) => {
        const room = event.translationY - slid.value * CELL;
        const at = base.value.indexOf(one) + slid.value;

        if (room > CELL / 2 && at < order.length - 1) {
          slid.value += 1;
          scheduleOnRN(place, one, slid.value);
        } else if (room < -CELL / 2 && at > 0) {
          slid.value -= 1;
          scheduleOnRN(place, one, slid.value);
        }

        lift.value = event.translationY - slid.value * CELL;
      })
      .onFinalize(() => {
        lift.value = withTiming(0, { duration: 120 });
        scheduleOnRN(settle);
      });

  const keys = live.map((option) => option.value);

  return (
    <View
      className="gap-1 border-r border-border"
      style={{ width: RAIL_WIDTH }}
    >
      {live.map((option) => (
        <RailButton
          key={option.value}
          option={option}
          chosen={option.value === value}
          dragging={held === option.value}
          lift={lift}
          gesture={
            onReorder
              ? Gesture.Exclusive(dragOf(option.value, keys), slide)
              : slide
          }
          theme={theme}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
};

interface ButtonProps<T extends string> {
  option: RailOption<T>;
  chosen: boolean;
  dragging: boolean;
  lift: ReturnType<typeof useSharedValue<number>>;
  gesture:
    ReturnType<typeof Gesture.Exclusive> | ReturnType<typeof Gesture.Pan>;
  theme: ReturnType<typeof useTheme>;
  onPress: () => void;
}

const RailButton = <T extends string>({
  option,
  chosen,
  dragging,
  lift,
  gesture,
  theme,
  onPress,
}: ButtonProps<T>) => {
  const float = useAnimatedStyle(() =>
    dragging
      ? {
          transform: [{ translateY: lift.value }],
          zIndex: 2,
          opacity: 0.95,
        }
      : {},
  );

  const button = (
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
  );

  return (
    <Reanimated.View style={float}>
      <GestureDetector gesture={gesture}>{button}</GestureDetector>
    </Reanimated.View>
  );
};
