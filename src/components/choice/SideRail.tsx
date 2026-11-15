import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useTextScale } from '@/hooks/useTextScale';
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
  bottomInset?: number;
}

export const RAIL_WIDTH = 88;

const SWIPE = 40;
const BUTTON = 62;
const LABEL_SIZE = 11;

interface Slot {
  y: number;
  height: number;
}

const useHighlight = (slot: Slot | undefined) => {
  const [y] = useState(() => new Animated.Value(0));
  const [height] = useState(() => new Animated.Value(0));
  const placed = useRef(false);

  useEffect(() => {
    if (!slot) return;

    if (!placed.current) {
      y.setValue(slot.y);
      height.setValue(slot.height);
      placed.current = true;
      return;
    }

    Animated.parallel([
      Animated.spring(y, { toValue: slot.y, useNativeDriver: true }),
      Animated.spring(height, { toValue: slot.height, useNativeDriver: true }),
    ]).start();
  }, [slot, y, height]);

  return { y, height, ready: slot !== undefined };
};

export const SideRail = <T extends string>({
  options,
  value,
  onChange,
  bottomInset = 0,
}: Props<T>) => {
  const theme = useTheme();
  const textScale = useTextScale().scale;
  const [frame, setFrame] = useState(0);
  const [content, setContent] = useState(0);
  const [slots, setSlots] = useState<Record<string, Slot>>({});
  const highlight = useHighlight(slots[value]);

  const step = useMemo(
    () => (delta: number) => {
      const at = options.findIndex((option) => option.value === value);
      const next = options[at + delta];

      if (next) onChange(next.value);
    },
    [options, value, onChange],
  );

  const slide = usePanGesture({
    enabled: content <= frame,
    activeOffsetY: [-SWIPE / 2, SWIPE / 2],
    failOffsetX: [-SWIPE / 2, SWIPE / 2],
    onDeactivate: (event) => {
      'worklet';
      if (Math.abs(event.translationY) < SWIPE) return;

      scheduleOnRN(step, event.translationY < 0 ? 1 : -1);
    },
  });

  return (
    <GestureDetector gesture={slide}>
      <ScrollArea
        className="border-r border-border"
        style={{ width: RAIL_WIDTH, flexGrow: 0 }}
        contentContainerStyle={{ gap: 4, paddingBottom: bottomInset }}
        onLayout={(event) => setFrame(event.nativeEvent.layout.height)}
        onContentSizeChange={(_width, height) => setContent(height)}
      >
        {highlight.ready ? (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 1,
              backgroundColor: `${theme.primary}1F`,
              transformOrigin: 'top',
              transform: [
                { translateY: highlight.y },
                { scaleY: highlight.height },
              ],
            }}
          />
        ) : null}

        {options.map((option) => {
          const chosen = option.value === value;

          return (
            <Press
              key={option.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: chosen }}
              onPress={() => onChange(option.value)}
              onLayout={(event) => {
                const { y, height } = event.nativeEvent.layout;

                setSlots((current) =>
                  current[option.value]?.y === y &&
                  current[option.value]?.height === height
                    ? current
                    : { ...current, [option.value]: { y, height } },
                );
              }}
              className="items-center justify-center gap-1 px-1 py-3"
              style={{ minHeight: BUTTON }}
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
                style={{ fontSize: LABEL_SIZE * textScale }}
              >
                {option.label}
              </Text>
            </Press>
          );
        })}
      </ScrollArea>
    </GestureDetector>
  );
};
