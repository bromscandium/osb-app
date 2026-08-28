import { useCallback, useEffect, useRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

interface Props<T> {
  values: readonly T[];
  index: number;
  label: (entry: T) => string;
  onPick: (entry: T) => void;
}

export const WHEEL_ITEM = 40;
export const WHEEL_ROWS = 5;
export const WHEEL_HEIGHT = WHEEL_ITEM * WHEEL_ROWS;

const BLOCKS = 21;
const MIDDLE = (BLOCKS - 1) / 2;
const CYCLES_FROM = 6;

const pad = (WHEEL_HEIGHT - WHEEL_ITEM) / 2;

export const Wheel = <T,>({ values, index, label, onPick }: Props<T>) => {
  const scroller = useRef<ScrollView>(null);
  const settled = useRef(false);
  const cyclic = values.length >= CYCLES_FROM;

  const blocks = cyclic ? BLOCKS : 1;
  const offset = cyclic ? MIDDLE * values.length : 0;
  const rolled = Array.from({ length: blocks }, () => values).flat();

  const restAt = useCallback(
    (at: number) => (offset + at) * WHEEL_ITEM,
    [offset],
  );

  useEffect(() => {
    const first = !settled.current;
    settled.current = true;

    scroller.current?.scrollTo({ y: restAt(index), animated: !first });
  }, [index, restAt]);

  return (
    <View style={{ height: WHEEL_HEIGHT }} className="flex-1">
      <ScrollView
        ref={scroller}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM}
        decelerationRate="fast"
        contentContainerStyle={{ paddingVertical: pad }}
        onMomentumScrollEnd={(event) => {
          const at = Math.round(event.nativeEvent.contentOffset.y / WHEEL_ITEM);
          const picked = ((at % values.length) + values.length) % values.length;
          const entry = values[picked];

          if (entry !== undefined) onPick(entry);
          if (cyclic) {
            scroller.current?.scrollTo({
              y: restAt(picked),
              animated: false,
            });
          }
        }}
      >
        {rolled.map((entry, at) => {
          const active = at % values.length === index;

          return (
            <Pressable
              key={at}
              accessibilityRole="button"
              accessibilityLabel={label(entry)}
              accessibilityState={{ selected: active }}
              onPress={() => onPick(entry)}
              style={{ height: WHEEL_ITEM }}
              className={cn(
                'items-center justify-center rounded-lg active:opacity-70',
                active && 'bg-secondary',
              )}
            >
              <Text variant="label" tone={active ? 'primary' : 'default'}>
                {label(entry)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};
