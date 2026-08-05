import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/icon';
import { ScrollArea } from '@/components/layout/scroll-area';
import type { IconName } from '@/components/icons/names';
import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

const ICON_LIST_HEIGHT = 380;

interface Props {
  label: string;
  searchPlaceholder: string;
  options: readonly IconName[];
  value: IconName | null;
  color: string;
  onChange: (icon: IconName) => void;
}

export const CustomIconField = ({
  label,
  searchPlaceholder,
  options,
  value,
  color,
  onChange,
}: Props) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const matching = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;

    return options.filter((name) => name.toLowerCase().includes(needle));
  }, [options, query]);

  const readable = (name: string) => name.replace(/([a-z])([A-Z])/g, '$1 $2');

  return (
    <View className="gap-1">
      <Text variant="label">{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
        className="h-11 flex-row items-center gap-3 rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <View
          className="h-7 w-7 items-center justify-center rounded-full"
          style={{ backgroundColor: `${color}33` }}
        >
          <Icon
            name={value ?? options[0] ?? 'Wallet'}
            size={16}
            color={color}
          />
        </View>
        <Text className="flex-1" tone={value ? 'default' : 'muted'}>
          {value ? readable(value) : label}
        </Text>
      </Pressable>

      <CustomOverlay visible={open} onClose={() => setOpen(false)}>
        <Text variant="heading" className="mb-3">
          {label}
        </Text>

        <View className="pb-3">
          <Input
            value={query}
            onChangeText={setQuery}
            placeholder={searchPlaceholder}
            autoCorrect={false}
          />
        </View>

        <ScrollArea style={{ maxHeight: ICON_LIST_HEIGHT }}>
          <View className="flex-row flex-wrap justify-center gap-3">
            {matching.map((name) => {
              const active = name === value;

              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    onChange(name);
                    setOpen(false);
                  }}
                  className={cn(
                    'h-16 w-16 items-center justify-center gap-1 rounded-xl border active:opacity-70',
                    active ? 'border-primary bg-secondary' : 'border-border',
                  )}
                >
                  <Icon name={name} size={26} color={color} />
                </Pressable>
              );
            })}
          </View>
        </ScrollArea>
      </CustomOverlay>
    </View>
  );
};
