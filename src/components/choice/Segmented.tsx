import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Option<T extends string> {
  value: T;
  label: string;
  tint?: string;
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
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    animation.start();

    return () => animation.stop();
  }, [index, position]);

  const step = options.length > 0 ? (width - PADDING * 2) / options.length : 0;

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ padding: PADDING }}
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
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            className="flex-1 items-center justify-center rounded-md px-1 py-2 active:opacity-70"
          >
            <Text
              variant="label"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              className="w-full text-center"
              tone={active ? 'primary' : 'muted'}
              style={active && option.tint ? { color: option.tint } : undefined}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
