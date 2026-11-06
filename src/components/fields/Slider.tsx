import { useRef, useState } from 'react';
import { PanResponder, View, type ViewInstance } from 'react-native';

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
  const box = useRef<ViewInstance>(null);
  const [originX, setOriginX] = useState(0);
  const [dragged, setDragged] = useState<number | null>(null);

  const shown = dragged ?? value;
  const share = max === min ? 0 : (shown - min) / (max - min);
  const travel = Math.max(0, room - KNOB);

  const at = (x: number): number | null => {
    if (disabled || travel <= 0) return null;

    const along = Math.min(1, Math.max(0, (x - KNOB / 2) / travel));

    return snapped(min + along * (max - min), min, max, step);
  };

  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponderCapture: () => true,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderGrant: (_event, gesture) =>
      setDragged(at(gesture.x0 - originX)),
    onPanResponderMove: (_event, gesture) =>
      setDragged(at(gesture.moveX - originX)),
    onPanResponderRelease: () => {
      if (dragged !== null && dragged !== value) onChange(dragged);
      setDragged(null);
    },
    onPanResponderTerminate: () => setDragged(null),
  });

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: shown }}
      accessibilityState={{ disabled }}
      ref={box}
      onLayout={(event) => {
        setRoom(event.nativeEvent.layout.width);
        box.current?.measureInWindow(setOriginX);
      }}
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
