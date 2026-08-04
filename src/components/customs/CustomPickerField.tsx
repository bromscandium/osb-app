import { ChevronDown, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import {
  CustomOptionList,
  type Option,
} from '@/components/customs/CustomOptionList';
import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/lib/theme';

interface Props<T extends string> {
  label: string;
  placeholder: string;
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
  searchPlaceholder?: string;
  createLabel?: string;
  onCreate?: () => void;
}

export const CustomPickerField = <T extends string>({
  label,
  placeholder,
  options,
  value,
  onChange,
  error,
  searchPlaceholder,
  createLabel,
  onCreate,
}: Props<T>) => {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const matching = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;

    return options.filter((option) =>
      `${option.label} ${option.hint ?? ''}`.toLowerCase().includes(needle),
    );
  }, [options, query]);
  const selected = options.find((option) => option.value === value);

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
        className="h-11 flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <Text className="flex-1" tone={selected ? 'default' : 'muted'}>
          {selected?.label ?? placeholder}
        </Text>
        <ChevronDown color={theme.mutedForeground} size={18} />
      </Pressable>

      {error ? (
        <Text variant="caption" tone="destructive">
          {error}
        </Text>
      ) : null}

      <CustomOverlay visible={open} onClose={() => setOpen(false)}>
        <Text variant="heading" className="mb-2">
          {label}
        </Text>
        {onCreate && createLabel ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setOpen(false);
              onCreate();
            }}
            className="mb-2 flex-row items-center gap-3 rounded-lg border border-border px-3 py-3 active:opacity-70"
          >
            <Plus color={theme.primary} size={18} />
            <Text className="text-primary">{createLabel}</Text>
          </Pressable>
        ) : null}

        {searchPlaceholder ? (
          <View className="pb-2">
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder={searchPlaceholder}
              autoCorrect={false}
            />
          </View>
        ) : null}

        <ScrollView>
          <CustomOptionList
            options={matching}
            selected={value ?? ('' as T)}
            onSelect={(next) => {
              onChange(next);
              setOpen(false);
            }}
          />
        </ScrollView>
      </CustomOverlay>
    </View>
  );
};
