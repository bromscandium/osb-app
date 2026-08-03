import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

export const CustomSegmented = <T extends string>({
  options,
  value,
  onChange,
}: Props<T>) => (
  <View className="flex-row rounded-lg border border-border p-1">
    {options.map((option) => {
      const active = option.value === value;

      return (
        <Pressable
          key={option.value}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
          onPress={() => onChange(option.value)}
          className={cn(
            'flex-1 items-center rounded-md py-2 active:opacity-70',
            active && 'bg-secondary',
          )}
        >
          <Text variant="label" tone={active ? 'primary' : 'muted'}>
            {option.label}
          </Text>
        </Pressable>
      );
    })}
  </View>
);
