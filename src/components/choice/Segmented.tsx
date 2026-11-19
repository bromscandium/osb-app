import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import { TAB_HEIGHT } from '@/config/spacing';
import { useUiScale } from '@/hooks/useSquare';
import { logTap } from '@/lib/log/ui';

interface Option<T extends string> {
  value: T;
  label: string;
  tint?: string;
  icon?: IconName;
}

interface Props<T extends string> {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

const PADDING = 4;

export const Segmented = <T extends string>({
  options,
  value,
  onChange,
}: Props<T>) => {
  const theme = useTheme();
  const height = Math.round(TAB_HEIGHT * useUiScale());

  const [width, setWidth] = useState(0);
  const [position] = useState(() => new Animated.Value(0));

  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  useEffect(() => {
    const animation = Animated.timing(position, {
      toValue: index,
      duration: 220,
      easing: Easing.out(Easing.poly(3)),
      useNativeDriver: true,
    });

    animation.start();

    return () => animation.stop();
  }, [index, position]);

  const step = options.length > 0 ? (width - PADDING * 2) / options.length : 0;

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ padding: PADDING, height }}
      className="flex-row rounded-lg border border-border"
    >
      {step > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: PADDING,
            top: PADDING,
            bottom: PADDING,
            width: step,
            borderRadius: 6,
            backgroundColor: theme.cardElevated,
            transform: [
              {
                translateX: position.interpolate({
                  inputRange: options.map((_, at) => at),
                  outputRange: options.map((_, at) => at * step),
                }),
              },
            ],
          }}
        />
      ) : null}

      {options.map((option) => {
        const active = option.value === value;

        return (
          <Press
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.label}
            onPress={() => {
              logTap({
                kind: 'segment',
                label: option.label,
                icon: option.icon,
              });
              onChange(option.value);
            }}
            className="flex-1 items-center justify-center rounded-md px-1 active:opacity-70"
          >
            {option.icon ? (
              <Icon
                name={option.icon}
                size={18}
                color={
                  active
                    ? (option.tint ?? theme.primary)
                    : theme.mutedForeground
                }
              />
            ) : (
              <Text
                variant="label"
                numberOfLines={1}
                className="w-full text-center"
                tone={active ? 'primary' : 'muted'}
                style={
                  active && option.tint ? { color: option.tint } : undefined
                }
              >
                {option.label}
              </Text>
            )}
          </Press>
        );
      })}
    </View>
  );
};
