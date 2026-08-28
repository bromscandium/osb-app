import { useState } from 'react';
import { PanResponder, View } from 'react-native';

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

  const share = max === min ? 0 : (value - min) / (max - min);
  const travel = Math.max(0, room - KNOB);

  const settle = (x: number) => {
    if (disabled || travel <= 0) return;

    const along = Math.min(1, Math.max(0, (x - KNOB / 2) / travel));

    onChange(snapped(min + along * (max - min), min, max, step));
  };

  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponderCapture: () => true,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderGrant: (event) => settle(event.nativeEvent.locationX),
    onPanResponderMove: (event) => settle(event.nativeEvent.locationX),
  });

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value }}
      accessibilityState={{ disabled }}
      onLayout={(event) => setRoom(event.nativeEvent.layout.width)}
      style={{ height: KNOB, opacity: disabled ? 0.5 : 1 }}
      className="justify-center"
      {...responder.panHandlers}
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
  );
};
