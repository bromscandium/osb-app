import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  title?: string;
  options: readonly Option<T>[];
  selected: readonly T[];
  onToggle: (value: T) => void;
}

export const CustomChipGroup = <T extends string>({
  title,
  options,
  selected,
  onToggle,
}: Props<T>) => (
  <View className="gap-2">
    {title ? (
      <Text variant="label" tone="muted">
        {title}
      </Text>
    ) : null}

    <View className="flex-row flex-wrap gap-2">
      {options.map((option) => {
        const active = selected.includes(option.value);

        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onToggle(option.value)}
            className={cn(
              'rounded-full border px-3 py-2 active:opacity-70',
              active ? 'border-primary bg-secondary' : 'border-border',
            )}
          >
            <Text
              variant="label"
              className={active ? 'text-primary' : undefined}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  </View>
);
