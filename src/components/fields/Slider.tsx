import { useState } from 'react';
import { View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '@/lib/theme';

interface Props {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

const TRACK = 6;
const KNOB = 24;
const SLOP = 8;

const snapped = (value: number, min: number, max: number, step: number) => {
  const steps = Math.round((value - min) / step);

  return Math.min(max, Math.max(min, min + steps * step));
};

export const Slider = ({
  value,
  min,
  max,
  step,
  label,
  disabled = false,
  onChange,
}: Props) => {
  const theme = useTheme();
  const [room, setRoom] = useState(0);
  const [dragged, setDragged] = useState<number | null>(null);

  const shown = dragged ?? value;
  const share = max === min ? 0 : (shown - min) / (max - min);
  const travel = Math.max(0, room - KNOB);

  const at = (x: number): number | null => {
    if (disabled || travel <= 0) return null;

    const along = Math.min(1, Math.max(0, (x - KNOB / 2) / travel));

    return snapped(min + along * (max - min), min, max, step);
  };

  const follow = (x: number) => setDragged(at(x));
  const settle = (x: number) => {
    const next = at(x);

    setDragged(null);
    if (next !== null && next !== value) onChange(next);
  };

  const pan = usePanGesture({
    enabled: !disabled,
    activeOffsetX: [-SLOP, SLOP],
    failOffsetY: [-SLOP, SLOP],
    onUpdate: (event) => {
      'worklet';
      scheduleOnRN(follow, event.x);
    },
    onDeactivate: (event) => {
      'worklet';
      scheduleOnRN(settle, event.x);
    },
  });

  const tap = useTapGesture({
    enabled: !disabled,
    onActivate: (event) => {
      'worklet';
      scheduleOnRN(settle, event.x);
    },
  });

  const gesture = useSimultaneousGestures(pan, tap);

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: shown }}
        accessibilityState={{ disabled }}
        onLayout={(event) => setRoom(event.nativeEvent.layout.width)}
        style={{ height: KNOB + SLOP * 2, opacity: disabled ? 0.5 : 1 }}
        className="justify-center"
      >
        <View
          style={{ height: TRACK, backgroundColor: `${theme.primary}26` }}
          className="w-full rounded-full"
        />

        <View
          style={{
            position: 'absolute',
            left: 0,
            width: KNOB / 2 + share * travel,
            height: TRACK,
            backgroundColor: theme.primary,
          }}
          className="rounded-full"
        />

        <View
          style={{
            position: 'absolute',
            left: share * travel,
            height: KNOB,
            width: KNOB,
            backgroundColor: theme.primary,
          }}
          className="rounded-full"
        />
      </View>
    </GestureDetector>
  );
};
