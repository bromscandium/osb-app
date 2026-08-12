import { Pressable, View } from 'react-native';
import { Stack } from '@/components/layout/Stack';

import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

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

export const ChipGroup = <T extends string>({
  title,
  options,
  selected,
  onToggle,
}: Props<T>) => (
  <Stack gap="inline">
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
              'h-10 flex-row items-center justify-center rounded-full border px-4',
              'active:opacity-70',
              active ? 'border-primary bg-secondary' : 'border-border',
            )}
          >
            <Text
              variant="label"
              numberOfLines={1}
              tone={active ? 'primary' : 'default'}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  </Stack>
);
