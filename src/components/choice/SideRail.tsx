import { useMemo, useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { ScrollArea } from '@/components/layout/ScrollArea';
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
  bottomInset?: number;
}

export const RAIL_WIDTH = 74;

const SWIPE = 40;
const BUTTON = 54;

export const SideRail = <T extends string>({
  options,
  value,
  onChange,
  bottomInset = 0,
}: Props<T>) => {
  const theme = useTheme();
  const [frame, setFrame] = useState(0);
  const [content, setContent] = useState(0);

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
        {options.map((option) => {
          const chosen = option.value === value;

          return (
            <Press
              key={option.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: chosen }}
              onPress={() => onChange(option.value)}
              className="items-center justify-center gap-1 px-1"
              style={[
                { minHeight: BUTTON },
                chosen ? { backgroundColor: `${theme.primary}1F` } : undefined,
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
        })}
      </ScrollArea>
    </GestureDetector>
  );
};
